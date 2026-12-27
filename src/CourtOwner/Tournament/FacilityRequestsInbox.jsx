// Chủ sân: yêu cầu thuê ca của BTC giải khác gửi tới các cơ sở của mình (GET /tournaments/facility-requests?status=,
// POST .../{requestId}/respond { approve, note }, từ chối phải có lý do). Quá hạn trả lời thì yêu cầu tự hủy, hoàn 100% cho BTC.
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useApi } from '../../hooks/useApi.js'
import { getFacilityRequests, respondFacilityRequest } from '../../api/tournamentOpsApi.js'
import { formatDate, formatDateTime, formatTime, formatVND } from '../shared.js'

const STATUS = {
  PENDING: ['Chờ trả lời', 'amber'],
  APPROVED: ['Đã đồng ý', 'green'],
  REJECTED: ['Đã từ chối', 'red'],
  WITHDRAWN: ['BTC đã rút', 'gray'],
  EXPIRED: ['Quá hạn', 'gray'],
}
const countdown = (until, now) => {
  const minutes = Math.floor((Date.parse(until) - now) / 60000)
  if (!(minutes > 0)) return 'sắp hết hạn'
  return minutes >= 60 ? `còn ${Math.floor(minutes / 60)} giờ ${minutes % 60} phút` : `còn ${minutes} phút`
}

// onChanged: đồng ý xong thì danh sách "Giải tại sân của tôi" có thêm giải
// focus: mở từ thông báo "Có giải đấu muốn thuê sân của bạn" (?facilityRequests=1): mở sẵn và cuộn tới khối này
export default function FacilityRequestsInbox({ onChanged, focus = false }) {
  const rootRef = useRef(null)
  useEffect(() => {
    if (focus) rootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [focus])
  const [status, setStatus] = useState('PENDING')
  // Số yêu cầu đang chờ luôn tính riêng để hiện trên tiêu đề dù đang lọc "Tất cả"
  const pending = useApi(() => getFacilityRequests('PENDING'), [], { initialData: [] })
  const all = useApi(() => getFacilityRequests(), [], { enabled: status === 'ALL', initialData: [] })
  const source = status === 'ALL' ? all : pending
  const list = source.data || []
  const pendingCount = (pending.data || []).length
  const [open, setOpen] = useState(() => (focus ? true : null)) // null = tự mở khi có yêu cầu chờ
  const expanded = open ?? pendingCount > 0
  const [rejecting, setRejecting] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState('')
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])

  const respond = async (request, approve) => {
    if (!approve && !note.trim()) { toast.error('Nhập lý do từ chối để gửi Ban tổ chức.'); return }
    setBusy(request.id)
    try {
      const { message } = await respondFacilityRequest(request.id, { approve, note: approve ? undefined : note.trim() })
      toast.success(message || (approve ? 'Đã đồng ý cho giải thuê sân.' : 'Đã từ chối, Ban tổ chức được hoàn tiền.'))
      setRejecting(null)
      setNote('')
      pending.refresh()
      all.refresh()
      if (approve) onChanged?.()
    } catch (error) {
      toast.error(error.message)
      // Yêu cầu đã đổi trạng thái (BTC rút, quá hạn): tải lại
      pending.refresh()
    } finally {
      setBusy('')
    }
  }

  return (
    <div ref={rootRef} className="snx-card" style={{ marginBottom: 24, scrollMarginTop: 80 }}>
      <div className="snx-row">
        <button type="button" className="snx-btn snx-btn--ghost" style={{ padding: 0 }} onClick={() => setOpen(!expanded)} aria-expanded={expanded}>
          <span className="material-symbols-outlined">{expanded ? 'expand_less' : 'expand_more'}</span>
          <h3 className="snx-card-title" style={{ fontSize: 16 }}>Yêu cầu thuê sân</h3>
        </button>
        {pendingCount > 0 && <span className="snx-badge snx-badge--red">{pendingCount} đang chờ</span>}
        <span className="snx-spacer" />
        {expanded && (
          <select className="snx-select" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc yêu cầu">
            <option value="PENDING">Đang chờ</option>
            <option value="ALL">Tất cả</option>
          </select>
        )}
      </div>
      {expanded && (
        <div style={{ marginTop: 10 }}>
          <p className="snx-muted" style={{ margin: '0 0 10px', fontSize: 13 }}>Ban tổ chức giải ở cơ sở khác muốn thuê thêm ca tại cơ sở của bạn. Các ca đang được giữ, tiền thuê giữ trong ví của Ban tổ chức; đồng ý thì tiền về dần khi từng ca kết thúc.</p>
          {source.error && <div className="snx-alert snx-alert--error">{source.error}</div>}
          {!source.error && !list.length && <p className="snx-muted" style={{ margin: 0 }}>{source.loading ? 'Đang tải…' : status === 'PENDING' ? 'Không có yêu cầu nào đang chờ.' : 'Chưa có yêu cầu nào.'}</p>}
          {list.length > 0 && (
            <div className="snx-list">
              {list.map((r) => {
                const state = String(r.status).toUpperCase()
                const [label, tone] = STATUS[state] || [r.status, 'gray']
                const slots = r.slots || []
                const price = slots.reduce((sum, slot) => sum + (Number(slot.price) || 0), 0)
                return (
                  <div key={r.id} className="snx-list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4 }}>
                    <div className="snx-row">
                      <strong style={{ fontSize: 14 }}>{r.tournamentName}</strong>
                      <span className={`snx-badge snx-badge--${tone}`}>{label}</span>
                      <span className="snx-spacer" />
                      {state === 'PENDING' && r.respondBy && <span className="snx-muted" style={{ fontSize: 13 }}>Trả lời trước {formatDateTime(r.respondBy)} ({countdown(r.respondBy, now)})</span>}
                    </div>
                    <div style={{ fontSize: 13 }}>
                      Ban tổ chức: <strong>{r.organizerName || '—'}</strong> · Cơ sở: {r.facilityName} · Gửi lúc {formatDateTime(r.createdAt)}
                    </div>
                    {slots.length > 0 && (
                      <div style={{ fontSize: 13 }}>
                        {slots.length} ca{price > 0 ? ` · ${formatVND(price)}` : ''}:{' '}
                        {slots.map((slot) => `${slot.courtName} ${formatDate(slot.startTime)} ${formatTime(slot.startTime)}–${formatTime(slot.endTime)}`).join('; ')}
                      </div>
                    )}
                    {r.requestNote && <div style={{ fontSize: 13 }}>Lời nhắn: {r.requestNote}</div>}
                    {r.ownerNote && <div className="snx-muted" style={{ fontSize: 13 }}>Bạn đã trả lời: {r.ownerNote}</div>}
                    {state === 'PENDING' && rejecting !== r.id && (
                      <div className="snx-row" style={{ gap: 6 }}>
                        <button type="button" className="snx-btn snx-btn--primary snx-btn--sm" disabled={busy === r.id} onClick={() => respond(r, true)}>Đồng ý</button>
                        <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={busy === r.id} onClick={() => { setRejecting(r.id); setNote('') }}>Từ chối</button>
                      </div>
                    )}
                    {rejecting === r.id && (
                      <div className="snx-stack" style={{ gap: 6 }}>
                        <textarea className="snx-input" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Lý do từ chối (gửi Ban tổ chức)" />
                        <div className="snx-row" style={{ gap: 6 }}>
                          <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" disabled={busy === r.id} onClick={() => setRejecting(null)}>Thôi</button>
                          <button type="button" className="snx-btn snx-btn--danger snx-btn--sm" disabled={busy === r.id} onClick={() => respond(r, false)}>Xác nhận từ chối</button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
