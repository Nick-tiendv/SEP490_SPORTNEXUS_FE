// Giải ở nhiều cơ sở (docs BE FE_LUONG_GIAI_DAU_MOI_DOT_2_5.md mục 8): giải vẫn có 1 cơ sở chính, sau khi được duyệt BTC xin thuê thêm ca ở cơ sở khác.
// PENDING: ca giữ cho giải, tiền thuê giữ trong ví BTC. APPROVED: xếp trận được. REJECTED / WITHDRAWN / EXPIRED: trả ca, hoàn 100%.
// Mỗi cơ sở chỉ có 1 yêu cầu đang mở; muốn thêm ca ở cơ sở đã đồng ý thì đặt sân như bình thường.
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useApi } from '../../hooks/useApi.js'
import { requestTournamentFacility, withdrawFacilityRequest } from '../../api/tournamentOpsApi.js'
import { getFacilityAvailability } from '../../api/owner/slotApi.js'
import { getFacilities as getPublicFacilities } from '../../api/player/facilityApi.js'
import { confirmDialog } from '../../components/common/confirm.js'
import FacilityPicker from './FacilityPicker.jsx'
import { formatDate, formatDateTime, formatTime, formatVND, toDateKey } from '../shared.js'

const STATUS = {
  PENDING: ['Chờ chủ sân trả lời', 'amber'],
  APPROVED: ['Đã đồng ý', 'green'],
  REJECTED: ['Bị từ chối', 'red'],
  WITHDRAWN: ['Đã rút', 'gray'],
  EXPIRED: ['Quá hạn trả lời', 'gray'],
}
// Ví đang mở ở thanh trên tải lại số dư (tiền thuê vừa giữ / vừa hoàn)
const refreshWallet = () => window.dispatchEvent(new Event('escrow_balance_updated'))

const countdown = (until, now) => {
  const minutes = Math.floor((Date.parse(until) - now) / 60000)
  if (!(minutes > 0)) return 'sắp hết hạn'
  return minutes >= 60 ? `còn ${Math.floor(minutes / 60)} giờ ${minutes % 60} phút` : `còn ${minutes} phút`
}

function RequestFacilityModal({ tournament, excludeIds, onClose, onDone }) {
  const facilities = useApi(() => getPublicFacilities(), [], { initialData: [] })
  const options = (facilities.data || []).filter((f) => !excludeIds.includes(String(f.id))
    && (!f.approvalStatus || String(f.approvalStatus).toUpperCase() === 'APPROVED'))
  const minDate = [toDateKey(tournament.startDate), toDateKey()].sort().pop()
  const maxDate = toDateKey(tournament.endDate)
  const [facilityId, setFacilityId] = useState('')
  const [date, setDate] = useState(minDate <= maxDate ? minDate : maxDate)
  const [reload, setReload] = useState(0)
  // Ca đã chọn qua các ngày: id → { price, label }
  const [picked, setPicked] = useState({})
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const day = useApi(() => getFacilityAvailability(facilityId, { date, categoryId: tournament.categoryId }), [facilityId, date, reload], { enabled: !!facilityId && !!date })
  const courts = (day.data?.courts || [])
    .filter((court) => !tournament.categoryId || String(court.categoryId) === String(tournament.categoryId))
    .map((court) => ({ ...court, slots: (court.slots || []).filter((slot) => slot.isBookable && !slot.isPast) }))
    .filter((court) => court.isBookable !== false && court.slots.length > 0)
  const pickedIds = Object.keys(picked)
  const total = Object.values(picked).reduce((sum, item) => sum + (Number(item.price) || 0), 0)
  const toggle = (court, slot) => setPicked((prev) => {
    const next = { ...prev }
    if (next[slot.id]) delete next[slot.id]
    else next[slot.id] = { price: slot.price, label: `${court.courtName} ${formatDate(slot.startTime)} ${formatTime(slot.startTime)}–${formatTime(slot.endTime)}` }
    return next
  })
  const changeFacility = (id) => { setFacilityId(id); setPicked({}) }

  const submit = async (event) => {
    event.preventDefault()
    if (!facilityId) { toast.error('Chọn cơ sở muốn thuê thêm.'); return }
    if (!pickedIds.length) { toast.error('Chọn ít nhất 1 ca sân.'); return }
    setBusy(true)
    try {
      const { data, message } = await requestTournamentFacility(tournament.id, { facilityId, courtSlotIds: pickedIds, note: note.trim() })
      // Cơ sở khác của chính BTC: BE đồng ý ngay (status APPROVED, "Đã thêm...")
      toast.success(message || (String(data?.status).toUpperCase() === 'APPROVED' ? 'Đã thêm cơ sở vào giải.' : 'Đã gửi yêu cầu, chờ chủ sân đồng ý.'))
      refreshWallet()
      onDone()
      onClose()
    } catch (error) {
      toast.error(error.message)
      // 409: có ca vừa bị đặt, chưa giữ ca nào, chưa trừ tiền → tải lại ca, bỏ các ca đã chọn để chọn lại
      if (error.status === 409) { setPicked({}); setReload((value) => value + 1) }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="snx-modal-backdrop" role="presentation">
      <form className="snx-modal" role="dialog" aria-modal="true" aria-labelledby="request-facility-title" onSubmit={submit} style={{ maxWidth: 640 }}>
        <div className="snx-modal-head">
          <div>
            <h2 id="request-facility-title" className="snx-card-title">Thuê thêm cơ sở</h2>
            <p className="snx-card-subtitle">Chọn các ca ở cơ sở khác. Ca được giữ cho giải và tiền thuê giữ trong ví tới khi chủ sân trả lời.</p>
          </div>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" onClick={onClose} aria-label="Đóng"><span className="material-symbols-outlined">close</span></button>
        </div>
        <div className="snx-stack" style={{ gap: 12 }}>
          <label className="snx-field">
            <span className="snx-label">Cơ sở</span>
            <FacilityPicker facilities={options} value={facilityId} onChange={changeFacility} loading={facilities.loading} />
            {facilities.error && <span style={{ color: '#b91c1c', fontSize: 13 }}>{facilities.error}</span>}
          </label>
          <label className="snx-field">
            <span className="snx-label">Ngày</span>
            <input className="snx-input" type="date" min={minDate} max={maxDate} value={date} onChange={(e) => setDate(e.target.value)} />
            <span className="snx-muted" style={{ fontSize: 13 }}>Trong thời gian giải ({formatDate(tournament.startDate)} – {formatDate(tournament.endDate)}). Đổi ngày để chọn thêm ca, các ca đã chọn vẫn giữ.</span>
          </label>
          {facilityId && (
            <div>
              <span className="snx-label">Ca trống cùng môn</span>
              {day.loading && !day.data && <p className="snx-muted">Đang tải ca…</p>}
              {day.error && <div className="snx-alert snx-alert--error">{day.error}</div>}
              {!day.loading && !day.error && courts.length === 0 && <p className="snx-muted">Cơ sở không còn ca trống cùng môn trong ngày này.</p>}
              <div className="snx-stack" style={{ gap: 8, maxHeight: 260, overflowY: 'auto' }}>
                {courts.map((court) => (
                  <div key={court.courtId}>
                    <strong style={{ fontSize: 14 }}>{court.courtName}</strong>
                    <div className="snx-row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                      {court.slots.map((slot) => (
                        <label key={slot.id} className={`snx-badge snx-badge--${picked[slot.id] ? 'blue' : 'gray'}`} style={{ cursor: 'pointer', gap: 4 }}>
                          <input type="checkbox" checked={!!picked[slot.id]} onChange={() => toggle(court, slot)} />
                          {formatTime(slot.startTime)}–{formatTime(slot.endTime)} · {formatVND(slot.price)}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <label className="snx-field">
            <span className="snx-label">Lời nhắn cho chủ sân (không bắt buộc)</span>
            <textarea className="snx-input" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          {pickedIds.length > 0 && (
            <div className="snx-alert snx-alert--info" style={{ display: 'block' }}>
              <strong>{pickedIds.length} ca · tổng {formatVND(total)}</strong>
              <div style={{ fontSize: 13 }}>Số tiền này được giữ trong ví khi gửi. Chủ sân từ chối, bạn rút yêu cầu hoặc quá hạn trả lời thì hoàn 100%. Chủ sân đồng ý thì tiền chuyển dần khi từng ca kết thúc.</div>
            </div>
          )}
        </div>
        <div className="snx-modal-foot">
          <button type="button" className="snx-btn snx-btn--ghost" onClick={onClose}>Hủy</button>
          <button type="submit" className="snx-btn snx-btn--primary" disabled={busy || !facilityId || !pickedIds.length}>{busy ? 'Đang gửi…' : 'Gửi yêu cầu'}</button>
        </div>
      </form>
    </div>
  )
}

// requests: useApi của GET /tournaments/{id}/facilities (màn quản lý tải sẵn, hộp xếp sân dùng các cơ sở đã đồng ý)
export default function SecondaryFacilities({ tournament, requests, canRequest, onChanged }) {
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState('')
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  const list = requests.data || []
  // Cơ sở đã có yêu cầu đang mở (chờ / đã đồng ý) không chọn lại được
  const openIds = list.filter((r) => ['PENDING', 'APPROVED'].includes(String(r.status).toUpperCase())).map((r) => String(r.facilityId))

  const withdraw = async (request) => {
    if (!(await confirmDialog(`Rút yêu cầu thuê sân ở ${request.facilityName}? Các ca được trả lại và tiền thuê hoàn 100%.`, { title: 'Rút yêu cầu', confirmLabel: 'Rút yêu cầu' }))) return
    setBusy(request.id)
    try {
      const { message } = await withdrawFacilityRequest(request.id)
      toast.success(message || 'Đã rút yêu cầu, tiền thuê đã hoàn.')
      refreshWallet()
      requests.refresh()
      onChanged()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy('')
    }
  }

  return (
    <div style={{ marginBottom: 18 }}>
      <div className="snx-row" style={{ marginBottom: 8 }}>
        <h3 className="snx-card-title" style={{ fontSize: 15 }}>Cơ sở phụ</h3>
        <span className="snx-spacer" />
        {canRequest && <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => setAdding(true)}><span className="material-symbols-outlined" style={{ fontSize: 18 }}>add_business</span>Thuê thêm cơ sở</button>}
      </div>
      {requests.error && <div className="snx-alert snx-alert--error">{requests.error}</div>}
      {!requests.error && !list.length && <p className="snx-muted" style={{ margin: 0, fontSize: 13 }}>{requests.loading ? 'Đang tải…' : 'Giải chỉ dùng cơ sở chính. Cần thêm sân thì thuê thêm ca ở cơ sở khác.'}</p>}
      {list.length > 0 && (
        <div className="snx-list">
          {list.map((r) => {
            const status = String(r.status).toUpperCase()
            const [label, tone] = STATUS[status] || [r.status, 'gray']
            const slots = r.slots || []
            const price = slots.reduce((sum, slot) => sum + (Number(slot.price) || 0), 0)
            return (
              <div key={r.id} className="snx-list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4 }}>
                <div className="snx-row">
                  <strong style={{ fontSize: 14 }}>{r.facilityName}</strong>
                  <span className={`snx-badge snx-badge--${tone}`}>{label}</span>
                  {status === 'PENDING' && r.respondBy && <span className="snx-muted" style={{ fontSize: 13 }}>Hạn trả lời {formatDateTime(r.respondBy)} ({countdown(r.respondBy, now)})</span>}
                  <span className="snx-spacer" />
                  {status === 'PENDING' && <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" disabled={busy === r.id} onClick={() => withdraw(r)}>Rút yêu cầu</button>}
                </div>
                {r.facilityAddress && <div className="snx-muted" style={{ fontSize: 13 }}>{r.facilityAddress}</div>}
                {slots.length > 0 && (
                  <div style={{ fontSize: 13 }}>
                    {slots.length} ca{price > 0 ? ` · ${formatVND(price)}` : ''}:{' '}
                    {slots.map((slot) => `${slot.courtName} ${formatDate(slot.startTime)} ${formatTime(slot.startTime)}–${formatTime(slot.endTime)}`).join('; ')}
                  </div>
                )}
                {r.requestNote && <div className="snx-muted" style={{ fontSize: 13 }}>Lời nhắn: {r.requestNote}</div>}
                {r.ownerNote && <div style={{ fontSize: 13 }}>Chủ sân: {r.ownerNote}</div>}
              </div>
            )
          })}
        </div>
      )}
      {adding && <RequestFacilityModal tournament={tournament} excludeIds={[String(tournament.facilityId), ...openIds]} onClose={() => setAdding(false)} onDone={() => { requests.refresh(); onChanged() }} />}
    </div>
  )
}
