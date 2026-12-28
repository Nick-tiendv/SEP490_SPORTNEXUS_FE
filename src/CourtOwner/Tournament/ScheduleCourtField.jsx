import { useEffect, useRef, useState } from 'react'
import { getCourtAvailability } from '../../api/owner/tournamentApi.js'
import { formatTime } from '../shared.js'

// Tổng phút các ca của những sân trong ids (list: kết quả court-availability)
const minutesOf = (ids, list) => list
  .filter((court) => ids.includes(String(court.courtId)))
  .reduce((sum, court) => sum + (court.slots || []).reduce((total, slot) => total + Math.max(0, Math.round((Date.parse(slot.endTime) - Date.parse(slot.startTime)) / 60000)), 0), 0)

// Ô chọn sân của 1 dòng "Lịch sân cần dùng": nút "Chọn sân" mở cửa sổ checkbox (GET /tournaments/court-availability).
// Đổi cơ sở / môn / ngày / buổi hoặc reloadToken tăng (sau lỗi 409) thì tải lại và bỏ các sân đã tick không còn trống.
// onChange(courtIds, heldMinutes): heldMinutes = tổng phút các ca của những sân đã tick (sân chọn được là sân còn trống mọi ca), để báo đủ / thiếu giờ sân
export default function ScheduleCourtField({ facilityId, categoryId, date, session, courtIds, heldMinutes = 0, onChange, reloadToken = 0 }) {
  const ready = Boolean(facilityId && categoryId && date && session)
  // Kết quả tải gần nhất kèm khóa (tham số + lần mở cửa sổ): khóa chưa khớp = đang tải
  const [result, setResult] = useState({ key: '', courts: null, error: '' })
  const [openCount, setOpenCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState([])
  const key = ready ? [facilityId, categoryId, date, session, reloadToken, openCount].join('|') : ''
  const loading = Boolean(key) && result.key !== key
  const courts = ready ? result.courts : null
  const error = result.key === key ? result.error : ''
  // Đọc giá trị mới nhất trong effect mà không tải lại mỗi lần tick
  const latest = useRef({ courtIds, heldMinutes, onChange })
  useEffect(() => { latest.current = { courtIds, heldMinutes, onChange } })

  useEffect(() => {
    // Chưa tick sân và chưa mở cửa sổ thì chưa cần gọi API
    if (!ready || (!openCount && !latest.current.courtIds.length)) return undefined
    let alive = true
    getCourtAvailability({ facilityId, categoryId, date, session })
      .then((list) => {
        if (!alive) return
        setResult({ key, courts: list, error: '' })
        const free = new Set(list.filter((court) => court.available).map((court) => String(court.courtId)))
        const { courtIds: current, heldMinutes: held, onChange: change } = latest.current
        const keep = current.filter((id) => free.has(id))
        // Đổi ngày / buổi thì số ca của sân đổi theo: báo lại tổng phút dù không bỏ sân nào
        const minutes = minutesOf(keep, list)
        if (keep.length !== current.length || minutes !== held) change(keep, minutes)
        setDraft((prev) => prev.filter((id) => free.has(id)))
      })
      .catch((err) => { if (alive) setResult({ key, courts: null, error: err.message }) })
    return () => { alive = false }
  }, [key, ready, openCount, facilityId, categoryId, date, session])

  const nameOf = (id) => courts?.find((court) => String(court.courtId) === id)?.courtName
  const summary = courtIds.length ? `${courtIds.length} sân: ${courtIds.map((id) => nameOf(id) || '…').join(', ')}` : 'Chọn sân'
  const toggle = (id) => setDraft((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  // Mỗi lần mở cửa sổ đều tải lại để thấy tình trạng mới nhất
  const openPicker = () => { setDraft(courtIds); setOpen(true); setOpenCount((value) => value + 1) }
  const apply = () => { onChange(draft, minutesOf(draft, courts || [])); setOpen(false) }

  return (
    <>
      <button
        type="button"
        className="snx-btn snx-btn--secondary"
        disabled={!ready}
        title={ready ? summary : 'Chọn cơ sở, bộ môn, ngày và buổi trước'}
        onClick={openPicker}
        style={{ justifyContent: 'flex-start', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', minWidth: 0 }}
      >
        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>stadium</span>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{summary}</span>
      </button>

      {open && (
        <div className="snx-modal-backdrop" role="presentation" style={{ zIndex: 1100 }}>
          <div className="snx-modal" role="dialog" aria-modal="true" aria-labelledby="court-picker-title">
            <div className="snx-modal-head">
              <div>
                <h2 id="court-picker-title" className="snx-card-title">Chọn sân</h2>
                <p className="snx-card-subtitle">Sân được giữ ngay khi gửi giải, tự trả lại nếu sau 24 giờ chưa được duyệt.</p>
              </div>
              <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" aria-label="Đóng" onClick={() => setOpen(false)}><span className="material-symbols-outlined">close</span></button>
            </div>
            {loading && <p className="snx-muted">Đang tải danh sách sân…</p>}
            {!loading && error && <p className="snx-muted" style={{ color: '#B91C1C' }}>{error}</p>}
            {!loading && !error && courts?.length === 0 && <p className="snx-muted">Cơ sở chưa có sân con đang hoạt động cho môn này.</p>}
            {!loading && !error && courts?.length > 0 && (
              <div className="snx-stack" style={{ gap: 6 }}>
                {courts.map((court) => {
                  const id = String(court.courtId)
                  const busy = (court.slots || []).filter((slot) => !slot.available)
                  const hint = busy.map((slot) => `${formatTime(slot.startTime)}–${formatTime(slot.endTime)}: ${slot.reason}`).join('\n')
                  return (
                    <label key={id} className="snx-list-item" title={court.available ? undefined : hint || court.reason} style={{ cursor: court.available ? 'pointer' : 'not-allowed', opacity: court.available ? 1 : 0.55, alignItems: 'flex-start' }}>
                      <input type="checkbox" disabled={!court.available} checked={draft.includes(id)} onChange={() => toggle(id)} style={{ marginTop: 3 }} />
                      <div>
                        <strong style={{ fontSize: 14 }}>{court.courtName}</strong>
                        <div className="snx-muted">{court.available ? `${court.totalSlots} ca` : court.reason}</div>
                      </div>
                    </label>
                  )
                })}
              </div>
            )}
            <div className="snx-modal-foot">
              <button type="button" className="snx-btn snx-btn--secondary" onClick={() => setOpen(false)}>Hủy</button>
              <button type="button" className="snx-btn snx-btn--primary" disabled={loading} onClick={apply}>Xong ({draft.length} sân)</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
