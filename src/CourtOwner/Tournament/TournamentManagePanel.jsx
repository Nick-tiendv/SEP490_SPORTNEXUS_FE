import { useState } from 'react'
import { toast } from 'sonner'
import { useApi } from '../../hooks/useApi.js'
import {
  addTournamentStaff, assignMatchCourt, assignMatchOfficials, autoScheduleTournament, blockCourts, decideMatchComplaint, decideRegistration,
  getCourtSchedule, getCourts, getTournament, getFacilitySlots, getMatchComplaints, getTournamentStaff, releaseCourts, removeTournamentStaff,
  rescheduleMatch, resolveMatchComplaint, updateTournamentInfo, updateTournamentStaff,
} from '../../api/owner'
import { getReportReasons } from '../../api/player/reportApi.js'
import MatchScoreModal from '../../components/common/MatchScoreModal.jsx'
import { confirmDialog } from '../../components/common/confirm.js'
import { uploadImage } from '../../api/player/uploadApi.js'
import { tournamentDocuments } from '../../api/admin/tournamentApi.js'
import TournamentDocumentsField from './TournamentDocumentsField.jsx'
import { documentsPayload, documentsToValue, missingDocumentError } from './tournamentDocuments.js'
import { lookupAccountByPhone } from '../../api/player/bookingApi.js'
import { addDays, formatDate, formatDateTime, formatTime, toDateKey, toTimeSpan } from '../shared.js'
import { BREAK_MINUTES_MAX, MATCH_MINUTES_MAX, MATCH_MINUTES_MIN, addMinutesToTime, dateLimits, dateTimeForApi, validateMatchTime, validateTournamentDates } from './tournamentRules.js'

// Ngày ISO -> giá trị cho <input type="date">.
const dateInput = (value) => (value ? toDateKey(value) : '')

function EditInfoModal({ tournament, isPlayer, onClose, onSaved }) {
  // Hồ sơ giải theo ô (documents[]) nằm ở chi tiết giải, danh sách giải không có
  const detail = useApi(() => getTournament(tournament.id), [tournament.id])
  const [docsEdit, setDocsEdit] = useState(null) // null = chưa đổi hồ sơ (không gửi documents, BE giữ nguyên)
  const docs = docsEdit || documentsToValue(tournamentDocuments(detail.data))
  const [original] = useState(() => ({
    startDate: dateInput(tournament.startDate),
    endDate: dateInput(tournament.endDate),
    registrationDeadline: dateInput(tournament.registrationDeadline),
  }))
  const [form, setForm] = useState({
    name: tournament.name || '',
    ...original,
    imageUrl: tournament.imageUrl || '',
    rules: tournament.rules || '',
  })
  const limits = dateLimits(form.startDate)
  // Chỉ áp luật ngày mới cho ô vừa đổi: giải tạo theo luật cũ vẫn sửa được tên / điều lệ.
  const dirty = (...keys) => keys.some((key) => form[key] !== original[key])
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const upload = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      setForm((prev) => ({ ...prev, imageUrl: '' }))
      const url = await uploadImage(file, 'tournament')
      setForm((prev) => ({ ...prev, imageUrl: url }))
    } catch (error) {
      toast.error(error.message || 'Không tải được ảnh.')
    } finally {
      setUploading(false)
    }
  }
  const submit = async (event) => {
    event.preventDefault()
    if (!form.name.trim()) { toast.error('Vui lòng nhập tên giải.'); return }
    const changed = new Set(['startDate', 'endDate', 'registrationDeadline'].filter((key) => dirty(key)))
    const dateError = validateTournamentDates(form, { requireDates: false, changed })
    if (dateError) { toast.error(dateError); return }
    const documentError = docsEdit ? missingDocumentError(docsEdit, { contractRequired: isPlayer }) : ''
    if (documentError) { toast.error(documentError); return }
    setBusy(true)
    try {
      // Field null thì BE giữ nguyên.
      await updateTournamentInfo(tournament.id, {
        name: form.name.trim(),
        startDate: form.startDate || null,
        endDate: form.endDate || null,
        registrationDeadline: form.registrationDeadline || null,
        imageUrl: form.imageUrl || null,
        rules: form.rules.trim() || null,
        // Chỉ gửi hồ sơ khi có thay đổi: documents là toàn bộ danh sách (ô bỏ khỏi mảng = xóa)
        ...(docsEdit ? { documents: documentsPayload(docsEdit) } : {}),
      })
      toast.success('Đã lưu thông tin giải.')
      onSaved()
      onClose()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="snx-modal-backdrop" role="presentation">
      <form className="snx-modal" role="dialog" aria-modal="true" aria-labelledby="edit-tournament-title" onSubmit={submit}>
        <div className="snx-modal-head">
          <h2 id="edit-tournament-title" className="snx-card-title">Sửa thông tin giải</h2>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" onClick={onClose} aria-label="Đóng"><span className="material-symbols-outlined">close</span></button>
        </div>
        <div className="snx-stack" style={{ gap: 12 }}>
          <label className="snx-field">Tên giải<input className="snx-input" maxLength={200} value={form.name} onChange={set('name')} /></label>
          <div className="snx-form-grid">
            <label className="snx-field">Ngày bắt đầu<input className="snx-input" type="date" min={dirty('startDate') ? limits.minStart : undefined} value={form.startDate} onChange={set('startDate')} /></label>
            <label className="snx-field">Ngày kết thúc<input className="snx-input" type="date" min={form.startDate} max={dirty('startDate', 'endDate') ? limits.maxEnd : undefined} value={form.endDate} onChange={set('endDate')} /></label>
            <label className="snx-field">Hạn đăng ký<input className="snx-input" type="date" max={dirty('startDate', 'registrationDeadline') ? limits.maxDeadline : form.startDate || undefined} value={form.registrationDeadline} onChange={set('registrationDeadline')} /></label>
          </div>
          <p className="snx-muted" style={{ margin: 0, fontSize: 12 }}>Giải kéo dài tối đa 1 tháng. Hạn đăng ký phải trước ngày bắt đầu ít nhất 48 giờ.</p>
          <div className="snx-field">Ảnh bìa
            <div className="snx-row">
              {form.imageUrl && <img src={form.imageUrl} alt="Ảnh bìa giải" style={{ width: 120, height: 68, objectFit: 'cover', borderRadius: 8 }} />}
              <label className="snx-btn snx-btn--secondary snx-btn--sm" style={{ cursor: 'pointer' }}>
                {uploading ? 'Đang tải…' : form.imageUrl ? 'Đổi ảnh' : 'Tải ảnh lên'}
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={uploading} onChange={(e) => { upload(e.target.files[0]); e.target.value = '' }} />
              </label>
            </div>
          </div>
          <label className="snx-field">Điều lệ giải<textarea className="snx-textarea" rows={4} maxLength={4000} value={form.rules} onChange={set('rules')} /></label>
          <div className="snx-field">
            <span>Hồ sơ gửi Admin</span>
            {detail.loading && !detail.data
              ? <span className="snx-muted">Đang tải hồ sơ…</span>
              : <TournamentDocumentsField value={docs} onChange={setDocsEdit} contractRequired={isPlayer} />}
          </div>
        </div>
        <div className="snx-modal-foot">
          <button type="button" className="snx-btn snx-btn--ghost" onClick={onClose}>Hủy</button>
          <button type="submit" className="snx-btn snx-btn--primary" disabled={busy || uploading}>Lưu</button>
        </div>
      </form>
    </div>
  )
}

// rentedLocked: giải người ngoài tổ chức đã được duyệt → ca Ban tổ chức đã thuê chủ sân không tự trả được (chỉ Admin).
function CourtBlockForm({ tournamentId, courts, startDate, endDate, blockedCourtIds, rentedLocked, onDone }) {
  const today = toDateKey()
  // Mặc định các ngày thi đấu của giải (không lùi về trước hôm nay)
  const from = startDate && dateInput(startDate) > today ? dateInput(startDate) : today
  const to = endDate && dateInput(endDate) > from ? dateInput(endDate) : from
  const [form, setForm] = useState({ courtIds: [], dateFrom: from, dateTo: to, startTime: '', endTime: '' })
  const [busy, setBusy] = useState('')
  const [conflicts, setConflicts] = useState([])
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const run = async (mode) => {
    if (form.dateTo < form.dateFrom) { toast.error('Ngày kết thúc phải sau ngày bắt đầu.'); return }
    if (mode === 'block' && !form.courtIds.length) { toast.error('Chọn ít nhất 1 sân để giữ.'); return }
    const body = {
      courtIds: form.courtIds.length ? form.courtIds : null,
      dateFrom: form.dateFrom,
      dateTo: form.dateTo,
      startTime: toTimeSpan(form.startTime),
      endTime: toTimeSpan(form.endTime),
    }
    setBusy(mode)
    try {
      if (mode === 'block') {
        const r = await blockCourts(tournamentId, body)
        setConflicts(r?.conflicts || [])
        toast.success(`Đã giữ ${r?.blockedSlots ?? 0} ca (đã giữ trước đó ${r?.alreadyBlockedSlots ?? 0}).`)
      } else {
        // message của BE nói rõ số ca đã trả và số ca Ban tổ chức đã thuê vẫn giữ.
        const { data: r, message } = await releaseCourts(tournamentId, body)
        setConflicts(r?.conflicts || [])
        toast.success(message || `Đã trả ${r?.blockedSlots ?? r?.matchedSlots ?? 0} ca cho khách đặt.`)
      }
      onDone()
    } catch (error) {
      toast.error(error.message)
      if (mode === 'release') onDone()
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="snx-stack" style={{ gap: 10 }}>
      <div className="snx-row">
        {courts.map((c) => {
          const id = String(c.id)
          const on = form.courtIds.includes(id)
          return (
            <button key={id} type="button" className="snx-chip" aria-pressed={on} title={blockedCourtIds.has(id) ? 'Sân này đang có ca giữ cho giải' : undefined} onClick={() => setForm({ ...form, courtIds: on ? form.courtIds.filter((x) => x !== id) : [...form.courtIds, id] })}>
              {c.name}{blockedCourtIds.has(id) && <span style={{ color: '#B45309', fontWeight: 700 }}> ✓ đã giữ</span>}
            </button>
          )
        })}
      </div>
      <div className="snx-form-grid">
        <label className="snx-field">Từ ngày<input className="snx-input" type="date" value={form.dateFrom} onChange={set('dateFrom')} /></label>
        <label className="snx-field">Đến ngày<input className="snx-input" type="date" min={form.dateFrom} value={form.dateTo} onChange={set('dateTo')} /></label>
        <label className="snx-field">Từ giờ<input className="snx-input" type="time" value={form.startTime} onChange={set('startTime')} /></label>
        <label className="snx-field">Đến giờ<input className="snx-input" type="time" value={form.endTime} onChange={set('endTime')} /></label>
      </div>
      {rentedLocked && (
        <div className="snx-alert snx-alert--warning">
          Giải đã được duyệt: các ca Ban tổ chức đã thuê không tự trả được. Liên hệ Quản trị viên nếu cần đổi ca. Bấm "Trả ca" chỉ trả các ca không thuộc phần đã thuê.
        </div>
      )}
      <div className="snx-row">
        <span className="snx-muted">Trả ca: bỏ trống sân và giờ = trả mọi ca chưa tới giờ đang giữ.</span>
        <span className="snx-spacer" />
        <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={!!busy} onClick={() => run('release')}>Trả ca</button>
        <button type="button" className="snx-btn snx-btn--primary snx-btn--sm" disabled={!!busy} onClick={() => run('block')}>Giữ sân cho giải</button>
      </div>
      {conflicts.length > 0 && (
        <div className="snx-alert snx-alert--error" style={{ flexDirection: 'column' }}>
          <strong>{conflicts.length} ca không giữ được:</strong>
          {conflicts.slice(0, 8).map((c) => <span key={c.slotId}>{c.courtName} {formatDateTime(c.startTime)}: {c.reason}</span>)}
        </div>
      )}
    </div>
  )
}

// Lịch sân của giải theo ngày (GET /court-schedule): sân nào đang giữ khung giờ nào, trận nào đá sân nào lúc mấy giờ.
// scheduled: TournamentMatchCourtItem { matchId, roundName, status, courtId, courtName, startTime, endTime }; tên đấu thủ lấy từ sơ đồ.
function CourtScheduleView({ blocks, scheduled, matches }) {
  const byId = new Map(matches.map((m) => [String(m.id), m]))
  const days = new Map()
  const dayOf = (value) => {
    const key = toDateKey(value)
    if (!days.has(key)) days.set(key, { key, blocks: [], matches: [] })
    return days.get(key)
  }
  for (const b of blocks) if (b.startTime) dayOf(b.startTime).blocks.push(b)
  for (const s of scheduled) if (s.startTime && s.courtName) dayOf(s.startTime).matches.push(s)
  const byTime = (x, y) => new Date(x.startTime) - new Date(y.startTime)
  const list = [...days.values()].sort((x, y) => x.key.localeCompare(y.key))

  if (!list.length) return <p className="snx-muted">Chưa giữ sân và chưa xếp trận nào.</p>
  return (
    <div className="snx-stack" style={{ gap: 12 }}>
      {list.map((day) => (
        <div key={day.key} style={{ border: '1px solid #E2E8F0', borderRadius: 12, padding: '10px 12px' }}>
          <strong style={{ fontSize: 14 }}>{new Date(`${day.key}T00:00:00`).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}</strong>
          <div className="snx-row" style={{ margin: '8px 0', gap: 6 }}>
            <span className="snx-muted" style={{ fontSize: 12.5 }}>Sân đang giữ:</span>
            {day.blocks.length === 0
              ? <span className="snx-muted" style={{ fontSize: 12.5 }}>không có</span>
              : day.blocks.sort(byTime).map((b) => <span key={`${b.courtId}|${b.startTime}`} className="snx-badge snx-badge--amber">{b.courtName} {formatTime(b.startTime)} – {formatTime(b.endTime)} ({b.slotCount} ca)</span>)}
          </div>
          {day.matches.length === 0 ? <p className="snx-muted" style={{ margin: 0, fontSize: 12.5 }}>Chưa xếp trận nào trong ngày.</p> : (
            <div className="snx-list">
              {day.matches.sort(byTime).map((s) => {
                const m = byId.get(String(s.matchId))
                return (
                  <div key={s.matchId} className="snx-list-item" style={{ padding: '6px 10px' }}>
                    <strong style={{ minWidth: 104 }}>{formatTime(s.startTime)} – {formatTime(s.endTime)}</strong>
                    <span className="snx-badge snx-badge--blue">{s.courtName}</span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      {s.roundName || m?.roundName ? <span className="snx-muted">{s.roundName || m.roundName}: </span> : null}
                      {m ? `${m.a?.name || 'Chờ xác định'} vs ${m.b?.name || 'Chờ xác định'}` : 'Trận đấu'}
                    </span>
                    {['FINISHED', 'COMPLETED'].includes(String(s.status).toUpperCase()) && <span className="snx-badge snx-badge--gray">Đã xong</span>}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// Tự xếp lịch: bỏ trống số phút = mỗi trận một ca; bỏ trống "xếp từ" = từ bây giờ (ca đã giữ sớm nhất chưa qua giờ);
// giờ nghỉ giữa các trận chỉ dùng khi có số phút mỗi trận.
// suggestedMinutes: thời lượng trận ước tính theo thể thức của giải (estimatedMatchMinutes), điền sẵn làm gợi ý
function AutoScheduleModal({ busy, suggestedMinutes, onClose, onSubmit }) {
  const [form, setForm] = useState({ matchMinutes: suggestedMinutes ? String(Math.min(MATCH_MINUTES_MAX, Math.max(MATCH_MINUTES_MIN, suggestedMinutes))) : '', startFrom: '', breakMinutes: '' })
  const submit = (event) => {
    event.preventDefault()
    const minutes = form.matchMinutes === '' ? null : Number(form.matchMinutes)
    if (minutes !== null && !(Number.isInteger(minutes) && minutes >= MATCH_MINUTES_MIN && minutes <= MATCH_MINUTES_MAX)) {
      toast.error(`Số phút mỗi trận từ ${MATCH_MINUTES_MIN} đến ${MATCH_MINUTES_MAX}.`)
      return
    }
    const breakMinutes = minutes === null || form.breakMinutes === '' ? null : Number(form.breakMinutes)
    if (breakMinutes !== null && !(Number.isInteger(breakMinutes) && breakMinutes >= 0 && breakMinutes <= BREAK_MINUTES_MAX)) {
      toast.error(`Giờ nghỉ giữa các trận từ 0 đến ${BREAK_MINUTES_MAX} phút.`)
      return
    }
    // <input type="datetime-local"> trả giờ địa phương không kèm múi giờ: đổi sang ISO
    onSubmit({ matchMinutes: minutes, startFrom: form.startFrom ? new Date(form.startFrom).toISOString() : null, breakMinutes })
  }

  return (
    <div className="snx-modal-backdrop" role="presentation">
      <form className="snx-modal" role="dialog" aria-modal="true" aria-labelledby="auto-schedule-title" onSubmit={submit}>
        <div className="snx-modal-head">
          <div>
            <h2 id="auto-schedule-title" className="snx-card-title">Tự xếp lịch & trọng tài</h2>
            <p className="snx-card-subtitle">Xếp các trận chưa có sân vào các ca đã giữ cho giải.</p>
          </div>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" onClick={onClose} aria-label="Đóng"><span className="material-symbols-outlined">close</span></button>
        </div>
        <div className="snx-stack" style={{ gap: 12 }}>
          <label className="snx-field">
            <span className="snx-label">Số phút mỗi trận (không bắt buộc)</span>
            <input className="snx-input" type="number" min={MATCH_MINUTES_MIN} max={MATCH_MINUTES_MAX} placeholder="Bỏ trống: mỗi trận một ca" value={form.matchMinutes} onChange={(e) => setForm({ ...form, matchMinutes: e.target.value })} />
            <span className="snx-muted" style={{ fontSize: 12.5 }}>Các trận xếp nối nhau trên từng sân theo số phút này, vẫn giữ thời gian nghỉ giữa 2 trận của cùng đấu thủ.{suggestedMinutes ? ` Gợi ý theo thể thức của giải: ≈ ${suggestedMinutes} phút / trận.` : ''}</span>
          </label>
          <label className="snx-field">
            <span className="snx-label">Xếp từ giờ (không bắt buộc)</span>
            <input className="snx-input" type="datetime-local" value={form.startFrom} onChange={(e) => setForm({ ...form, startFrom: e.target.value })} />
            <span className="snx-muted" style={{ fontSize: 12.5 }}>Ví dụ giữ sân từ 7h nhưng muốn trận đầu lúc 8h thì chọn 8:00.</span>
          </label>
          <label className="snx-field">
            <span className="snx-label">Nghỉ giữa các trận (phút, không bắt buộc)</span>
            <input className="snx-input" type="number" min={0} max={BREAK_MINUTES_MAX} placeholder={form.matchMinutes === '' ? 'Nhập số phút mỗi trận trước' : 'Bỏ trống: không nghỉ'} disabled={form.matchMinutes === ''} value={form.breakMinutes} onChange={(e) => setForm({ ...form, breakMinutes: e.target.value })} />
            <span className="snx-muted" style={{ fontSize: 12.5 }}>Khoảng trống giữa 2 trận liền nhau trên cùng sân. Ví dụ 30 phút + nghỉ 15 phút: 8:00, 8:45, 9:30…</span>
          </label>
        </div>
        <div className="snx-modal-foot">
          <button type="button" className="snx-btn snx-btn--ghost" onClick={onClose}>Hủy</button>
          <button type="submit" className="snx-btn snx-btn--primary" disabled={busy}>{busy ? 'Đang xếp…' : 'Xếp lịch'}</button>
        </div>
      </form>
    </div>
  )
}

// ISO -> giá trị cho <input type="datetime-local"> (giờ máy người dùng)
const dateTimeInput = (value) => {
  if (!value) return ''
  const d = new Date(value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Dời giờ 1 trận đã xếp (vd chung kết 14:00 sang 16:00): giữ sân và thời lượng, giờ mới phải nằm trong phần sân đã giữ
function RescheduleModal({ match, current, onClose, onDone }) {
  const [startTime, setStartTime] = useState(dateTimeInput(current?.startTime))
  const [busy, setBusy] = useState(false)
  const minutes = current?.startTime && current?.endTime ? Math.round((new Date(current.endTime) - new Date(current.startTime)) / 60000) : null
  const submit = async (event) => {
    event.preventDefault()
    if (!startTime) { toast.error('Chọn giờ bắt đầu mới.'); return }
    if (new Date(startTime) <= new Date()) { toast.error('Giờ bắt đầu phải ở tương lai.'); return }
    setBusy(true)
    try {
      const r = await rescheduleMatch(match.id, { startTime: new Date(startTime).toISOString() })
      toast.success(`Đã dời trận sang ${formatDateTime(r?.startTime)}${r?.courtName ? ` tại ${r.courtName}` : ''}.`)
      onDone()
      onClose()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="snx-modal-backdrop" role="presentation">
      <form className="snx-modal" role="dialog" aria-modal="true" aria-labelledby="reschedule-title" onSubmit={submit}>
        <div className="snx-modal-head">
          <div>
            <h2 id="reschedule-title" className="snx-card-title">Dời giờ trận</h2>
            <p className="snx-card-subtitle">{match.roundName || 'Trận'}: {match.a?.name || 'Chờ xác định'} vs {match.b?.name || 'Chờ xác định'}</p>
          </div>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" onClick={onClose} aria-label="Đóng"><span className="material-symbols-outlined">close</span></button>
        </div>
        <div className="snx-stack" style={{ gap: 12 }}>
          <p className="snx-muted" style={{ margin: 0 }}>
            Hiện tại: {current?.court || '—'} • {formatDateTime(current?.startTime)}{minutes ? ` (${minutes} phút)` : ''}
          </p>
          <label className="snx-field">
            <span className="snx-label">Giờ bắt đầu mới</span>
            <input className="snx-input" type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
            <span className="snx-muted" style={{ fontSize: 12.5 }}>Giữ nguyên sân và thời lượng trận. Giờ mới phải nằm trong các ca đã giữ cho giải, không trùng trận khác.</span>
          </label>
        </div>
        <div className="snx-modal-foot">
          <button type="button" className="snx-btn snx-btn--ghost" onClick={onClose}>Hủy</button>
          <button type="submit" className="snx-btn snx-btn--primary" disabled={busy || !startTime}>{busy ? 'Đang dời…' : 'Dời giờ'}</button>
        </div>
      </form>
    </div>
  )
}

// courtIds: các sân con của giải (sân có ca giữ cho giải / đang có trận); currentCourtId: sân trận đang xếp.
// Trận đã xếp chỉ đổi sang sân của giải; giải chỉ có 1 sân thì chỉ đổi giờ trên sân đó (BE chặn tương tự)
function AssignCourtModal({ match, tournamentId, facilityId, courtIds = [], currentCourtId = '', onClose, onAssigned }) {
  const rescheduling = !!currentCourtId
  const singleCourt = rescheduling && new Set([...courtIds, currentCourtId]).size <= 1
  const allowedCourt = (courtId) => !rescheduling || (singleCourt ? String(courtId) === currentCourtId : courtIds.includes(String(courtId)))
  const [date, setDate] = useState(match.time ? toDateKey(match.time) : toDateKey())
  const [slotId, setSlotId] = useState('')
  // 'slot': trận chiếm trọn một ca; 'time': BTC tự đặt giờ trong các ca đã giữ của một sân
  const [tab, setTab] = useState('slot')
  const [custom, setCustom] = useState({ courtId: '', startTime: '', endTime: '' })
  const [busy, setBusy] = useState(false)
  const day = useApi(() => getFacilitySlots(facilityId, date), [facilityId, date])
  const changeDate = (value) => { setDate(value); setSlotId(''); setCustom({ courtId: '', startTime: '', endTime: '' }) }
  // Chỉ ca chưa qua: ca đã giữ cho giải này hoặc ca còn trống.
  const options = (day.data?.courts || []).filter((c) => allowedCourt(c.courtId)).flatMap((c) => (c.slots || [])
    .filter((s) => !s.isPast && !s.bookingId && !s.matchId && (String(s.tournamentId || '') === String(tournamentId) || String(s.status).toUpperCase() === 'AVAILABLE'))
    .map((s) => ({ ...s, courtName: c.courtName, reserved: String(s.tournamentId || '') === String(tournamentId) })))
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
  // Sân có ca đã giữ cho giải trong ngày (kèm các ca đó) để BTC biết khung được đặt giờ
  const reservedCourts = (day.data?.courts || []).filter((c) => allowedCourt(c.courtId)).map((c) => ({
    courtId: String(c.courtId),
    courtName: c.courtName,
    slots: (c.slots || []).filter((s) => !s.isPast && String(s.tournamentId || '') === String(tournamentId))
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime)),
  })).filter((c) => c.slots.length > 0)
  const customCourt = reservedCourts.find((c) => c.courtId === custom.courtId)
  // Chọn giờ bắt đầu: giờ kết thúc tự điền = bắt đầu + độ dài một ca (sửa lại được)
  const changeStart = (startTime) => {
    const first = customCourt?.slots[0]
    const slotMinutes = first ? Math.round((new Date(first.endTime) - new Date(first.startTime)) / 60000) : 60
    setCustom((prev) => ({ ...prev, startTime, endTime: !prev.endTime || prev.endTime <= startTime ? addMinutesToTime(startTime, slotMinutes) : prev.endTime }))
  }

  const submit = async (event) => {
    event.preventDefault()
    let body = slotId
    if (tab === 'time') {
      if (!custom.courtId) { toast.error('Chọn sân.'); return }
      const error = validateMatchTime({ date, ...custom })
      if (error) { toast.error(error); return }
      body = { courtId: custom.courtId, startTime: dateTimeForApi(date, custom.startTime), endTime: dateTimeForApi(date, custom.endTime) }
    } else if (!slotId) { toast.error('Chọn một ca sân.'); return }
    setBusy(true)
    try {
      const r = await assignMatchCourt(match.id, body)
      toast.success(`Đã xếp ${r?.courtName || 'sân'} lúc ${formatDateTime(r?.startTime)}.`)
      onAssigned()
      onClose()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="snx-modal-backdrop" role="presentation">
      <form className="snx-modal" role="dialog" aria-modal="true" aria-labelledby="assign-title" onSubmit={submit}>
        <div className="snx-modal-head">
          <div>
            <h2 id="assign-title" className="snx-card-title">{rescheduling ? (singleCourt ? 'Đổi giờ thi đấu' : 'Đổi sân / giờ thi đấu') : 'Xếp sân cho trận'}</h2>
            <p className="snx-card-subtitle">{match.roundName ? `${match.roundName}: ` : ''}{match.a?.name || 'Chờ xác định'} vs {match.b?.name || 'Chờ xác định'}</p>
          </div>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" onClick={onClose} aria-label="Đóng"><span className="material-symbols-outlined">close</span></button>
        </div>
        <div className="snx-stack" style={{ gap: 12 }}>
          <div className="snx-row">
            <button type="button" className="snx-btn snx-btn--secondary snx-btn--icon" onClick={() => changeDate(addDays(date, -1))} aria-label="Ngày trước"><span className="material-symbols-outlined">chevron_left</span></button>
            <input className="snx-input" style={{ width: 'auto' }} type="date" value={date} onChange={(e) => changeDate(e.target.value)} aria-label="Ngày thi đấu" />
            <button type="button" className="snx-btn snx-btn--secondary snx-btn--icon" onClick={() => changeDate(addDays(date, 1))} aria-label="Ngày sau"><span className="material-symbols-outlined">chevron_right</span></button>
          </div>
          <div className="snx-row" style={{ gap: 8 }}>
            <button type="button" className={`snx-btn snx-btn--sm ${tab === 'slot' ? 'snx-btn--primary' : 'snx-btn--secondary'}`} onClick={() => setTab('slot')}>Theo ca</button>
            <button type="button" className={`snx-btn snx-btn--sm ${tab === 'time' ? 'snx-btn--primary' : 'snx-btn--secondary'}`} onClick={() => setTab('time')}>Tự đặt giờ</button>
          </div>
          {rescheduling && (
            <p className="snx-muted" style={{ margin: 0, fontSize: 12.5 }}>
              {singleCourt ? 'Giải chỉ có 1 sân nên chỉ đổi được giờ trên sân hiện tại.' : 'Chỉ đổi sang các sân đã chọn cho giải.'}
            </p>
          )}
          {day.error && <div className="snx-alert snx-alert--error">{day.error}</div>}
          {tab === 'time' ? (day.loading ? <p className="snx-muted">Đang tải ca…</p> : reservedCourts.length === 0 ? (
            <div className="snx-empty">Ngày này chưa có ca nào đã giữ cho giải.</div>
          ) : (
            <>
              <label className="snx-field">
                <span className="snx-label">Sân</span>
                <select className="snx-select" value={custom.courtId} onChange={(e) => setCustom({ courtId: e.target.value, startTime: '', endTime: '' })}>
                  <option value="">— Chọn sân —</option>
                  {reservedCourts.map((c) => <option key={c.courtId} value={c.courtId}>{c.courtName}</option>)}
                </select>
              </label>
              {customCourt && (
                <p className="snx-muted" style={{ margin: 0, fontSize: 12.5 }}>
                  Ca đã giữ: {customCourt.slots.map((s) => `${formatTime(s.startTime)}–${formatTime(s.endTime)}`).join(', ')}. Giờ trận phải nằm trọn trong các ca liền nhau này.
                </p>
              )}
              <div className="snx-form-grid">
                <label className="snx-field">
                  <span className="snx-label">Giờ bắt đầu</span>
                  <input className="snx-input" type="time" value={custom.startTime} disabled={!customCourt} onChange={(e) => changeStart(e.target.value)} />
                </label>
                <label className="snx-field">
                  <span className="snx-label">Giờ kết thúc</span>
                  <input className="snx-input" type="time" value={custom.endTime} disabled={!customCourt} onChange={(e) => setCustom({ ...custom, endTime: e.target.value })} />
                </label>
              </div>
              <p className="snx-muted" style={{ margin: 0, fontSize: 12.5 }}>Tiền thuê sân vẫn tính theo ca, đặt giờ trận không đổi tiền thuê.</p>
            </>
          )) : day.loading ? <p className="snx-muted">Đang tải ca…</p> : options.length === 0 ? (
            <div className="snx-empty">Không có ca trống trong ngày này.</div>
          ) : (
            <div className="snx-list" style={{ maxHeight: 320, overflowY: 'auto' }}>
              {options.map((s) => (
                <label key={s.id} className="snx-list-item" style={{ cursor: 'pointer' }}>
                  <input type="radio" name="slot" value={s.id} checked={slotId === String(s.id)} onChange={() => setSlotId(String(s.id))} />
                  <strong>{formatTime(s.startTime)} – {formatTime(s.endTime)}</strong>
                  <span>{s.courtName}</span>
                  <span className="snx-spacer" />
                  {s.reserved ? <span className="snx-badge snx-badge--amber">Đã giữ cho giải</span> : <span className="snx-badge snx-badge--green">Còn trống</span>}
                </label>
              ))}
            </div>
          )}
        </div>
        <div className="snx-modal-foot">
          <button type="button" className="snx-btn snx-btn--ghost" onClick={onClose}>Hủy</button>
          <button type="submit" className="snx-btn snx-btn--primary" disabled={busy || (tab === 'slot' ? !slotId : !custom.courtId || !custom.startTime || !custom.endTime)}>Xếp sân</button>
        </div>
      </form>
    </div>
  )
}

// BE 01/12: REFEREE nhập tỉ số trận được phân công, CHECKIN quét mã QR từng trận (bắt buộc tài khoản, tối đa số sân × 2), OTHER không có quyền.
// SCORER đã gộp vào REFEREE: nhân sự cũ vẫn hiện nhãn.
const STAFF_ROLES = [['REFEREE', 'Trọng tài'], ['CHECKIN', 'Điểm danh'], ['OTHER', 'Khác']]
const STAFF_ROLE_LABEL = { ...Object.fromEntries(STAFF_ROLES), SCORER: 'Trọng tài' }
const STAFF_ACCOUNT_TEXT = { REFEREE: 'nhập tỉ số các trận được phân công', SCORER: 'nhập tỉ số các trận được phân công', CHECKIN: 'quét mã QR điểm danh từng trận' }

// Nhân sự giải: trọng tài / nhân sự điểm danh phải có tài khoản SportNexus (accountId)
function StaffSection({ tournamentId, staff, onChanged, closed }) {
  const [form, setForm] = useState({ fullName: '', phone: '', role: 'REFEREE', accountId: '', note: '' })
  // Đang sửa nhân sự nào (null = form đang thêm mới)
  const [editingId, setEditingId] = useState(null)
  const [busy, setBusy] = useState(false)
  const startEdit = (m) => {
    setEditingId(m.id || m.staffId)
    setForm({ fullName: m.fullName || '', phone: m.phone || '', role: String(m.role || 'REFEREE').toUpperCase().replace('SCORER', 'REFEREE'), accountId: m.accountId || '', note: m.note || '' })
  }
  const cancelEdit = () => { setEditingId(null); setForm({ fullName: '', phone: '', role: 'REFEREE', accountId: '', note: '' }) }
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  // Đổi số điện thoại thì phải tìm lại tài khoản
  const setPhone = (e) => setForm({ ...form, phone: e.target.value, accountId: '' })
  // Trọng tài / nhân sự điểm danh phải có tài khoản: tìm theo số điện thoại (GET /api/accounts/lookup) để lấy họ tên + accountId
  const needsAccount = form.role !== 'OTHER'
  const [looking, setLooking] = useState(false)
  const findAccount = async () => {
    setLooking(true)
    try {
      const account = await lookupAccountByPhone(form.phone)
      const accountId = account?.id || account?.accountId || account?.userId
      if (!accountId) throw new Error('Không tìm thấy tài khoản với số điện thoại này.')
      setForm((prev) => ({ ...prev, accountId: String(accountId), fullName: account.fullName || account.username || prev.fullName }))
    } catch (error) {
      setForm((prev) => ({ ...prev, accountId: '' }))
      toast.error(error.message || 'Không tìm thấy tài khoản với số điện thoại này.')
    } finally {
      setLooking(false)
    }
  }
  const submit = async (event) => {
    event.preventDefault()
    if (needsAccount && !form.accountId) { toast.error('Trọng tài / nhân sự điểm danh phải có tài khoản: nhập số điện thoại rồi bấm Tìm.'); return }
    if (!form.fullName.trim() || !form.phone.trim()) { toast.error('Nhập họ tên và số điện thoại.'); return }
    setBusy(true)
    try {
      const payload = {
        fullName: form.fullName.trim(), phone: form.phone.trim(), role: form.role,
        accountId: form.accountId || null, note: form.note.trim() || null,
      }
      if (editingId) await updateTournamentStaff(tournamentId, editingId, payload)
      else await addTournamentStaff(tournamentId, payload)
      toast.success(editingId ? 'Đã cập nhật nhân sự.' : 'Đã thêm nhân sự.')
      setEditingId(null)
      setForm({ fullName: '', phone: '', role: 'REFEREE', accountId: '', note: '' })
      onChanged()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(false)
    }
  }
  const remove = async (member) => {
    if (!(await confirmDialog(`Xóa ${member.fullName} khỏi nhân sự giải?`))) return
    try {
      await removeTournamentStaff(tournamentId, member.id || member.staffId)
      toast.success('Đã xóa nhân sự.')
      onChanged()
    } catch (error) {
      toast.error(error.message)
    }
  }
  return (
    <>
      <h3 className="snx-card-title" style={{ fontSize: 15, margin: '18px 0 8px' }}>Nhân sự giải ({staff.length})</h3>
      {staff.length > 0 && (
        <div className="snx-list" style={{ marginBottom: 10 }}>
          {staff.map((m) => (
            <div key={m.id || m.staffId} className="snx-list-item">
              <div style={{ flex: 1 }}>
                <strong style={{ fontSize: 14 }}>{m.fullName}</strong> <span className="snx-badge snx-badge--blue">{STAFF_ROLE_LABEL[String(m.role).toUpperCase()] || m.role}</span>
                <div className="snx-muted">{m.phone}{m.accountId && STAFF_ACCOUNT_TEXT[String(m.role).toUpperCase()] ? ` · Có tài khoản (${STAFF_ACCOUNT_TEXT[String(m.role).toUpperCase()]})` : ''}{m.note ? ` · ${m.note}` : ''}</div>
              </div>
              {!closed && <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" onClick={() => startEdit(m)} disabled={busy}>Sửa</button>}
              {!closed && <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" onClick={() => remove(m)}>Xóa</button>}
            </div>
          ))}
        </div>
      )}
      {!closed && (
        <form className="snx-form-grid" onSubmit={submit}>
          <label className="snx-field">Vai trò
            <select className="snx-select" value={form.role} onChange={set('role')}>{STAFF_ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            {form.role === 'CHECKIN' && <span className="snx-muted" style={{ fontSize: 12 }}>Quét mã QR từng trận tại bàn điểm danh. Tối đa số sân × 2 người mỗi giải.</span>}
          </label>
          <div className="snx-field">
            <label htmlFor="staff-phone">Số điện thoại</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input id="staff-phone" className="snx-input" maxLength={15} inputMode="tel" value={form.phone} onChange={setPhone} />
              <button type="button" className="snx-btn snx-btn--secondary" onClick={findAccount} disabled={looking || !form.phone.trim()}>{looking ? 'Đang tìm…' : 'Tìm'}</button>
            </div>
            {form.accountId
              ? <span style={{ fontSize: 12, color: '#15803d', fontWeight: 600 }}>✓ Đã gắn tài khoản{STAFF_ACCOUNT_TEXT[form.role] ? `: ${STAFF_ACCOUNT_TEXT[form.role]}` : ''}</span>
              : needsAccount && <span className="snx-muted" style={{ fontSize: 12 }}>Người này phải có tài khoản SportNexus.</span>}
          </div>
          <label className="snx-field">Họ tên<input className="snx-input" maxLength={100} value={form.fullName} onChange={set('fullName')} readOnly={!!form.accountId} placeholder={needsAccount ? 'Tự điền sau khi tìm' : ''} /></label>
          <label className="snx-field">Ghi chú<input className="snx-input" maxLength={200} value={form.note} onChange={set('note')} /></label>
          <div className="snx-field" style={{ justifyContent: 'flex-end', flexDirection: 'row', gap: 8 }}>
            {editingId && <button type="button" className="snx-btn snx-btn--secondary" onClick={cancelEdit} disabled={busy}>Hủy sửa</button>}
            <button type="submit" className="snx-btn snx-btn--primary" disabled={busy}>{editingId ? 'Lưu thay đổi' : 'Thêm nhân sự'}</button>
          </div>
        </form>
      )}
    </>
  )
}

// Khiếu nại kết quả trận: BTC giữ kết quả / chấp nhận (decide) hoặc sửa tỉ số và đóng (resolve UPDATE_SCORE).
// Người khiếu nại có 24 giờ chuyển Admin; đã chuyển Admin thì BTC không xử lý được nữa (BE trả 400).
const COMPLAINT_STATUS = {
  PENDING: ['Chờ BTC xử lý', 'amber'],
  OWNER_RESPONDED: ['BTC đã quyết định, chờ Admin', 'blue'],
  REJECTED: ['Đã bác, giữ kết quả', 'gray'],
  RESOLVED_NO_REFUND: ['Khiếu nại đúng', 'green'],
}
function ComplaintsSection({ tournamentId, onChanged }) {
  const [scope, setScope] = useState('OPEN')
  const complaints = useApi(() => getMatchComplaints(tournamentId, scope), [tournamentId, scope], { initialData: [] })
  const reasons = useApi(() => getReportReasons('MATCH'), [], { initialData: [] })
  const reasonLabel = (code) => {
    const reason = (reasons.data || []).find((r) => r.code === code)
    return reason?.title || reason?.label || code
  }
  const [acting, setActing] = useState(null) // { complaint, decision: 'REJECT' | 'ACCEPT' }
  const [note, setNote] = useState('')
  const [scoring, setScoring] = useState(null)
  const [busy, setBusy] = useState(false)
  const done = (message) => {
    toast.success(message)
    setActing(null)
    setScoring(null)
    setNote('')
    complaints.refresh()
    onChanged()
  }
  const decide = async () => {
    if (!note.trim()) { toast.error('Nhập lý do quyết định để gửi người khiếu nại.'); return }
    setBusy(true)
    try {
      await decideMatchComplaint(acting.complaint.id, acting.decision, note.trim())
      done(acting.decision === 'REJECT' ? 'Đã bác khiếu nại, giữ nguyên kết quả.' : 'Đã chấp nhận khiếu nại. Sửa tỉ số ở bảng trận nếu cần.')
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(false)
    }
  }
  const list = complaints.data || []
  return (
    <>
      <div className="snx-row" style={{ margin: '18px 0 8px' }}>
        <h3 className="snx-card-title" style={{ fontSize: 15 }}>Khiếu nại kết quả trận{scope === 'OPEN' && list.length ? ` (${list.length} đang mở)` : ''}</h3>
        <span className="snx-spacer" />
        <select className="snx-select" style={{ width: 'auto' }} value={scope} onChange={(e) => setScope(e.target.value)} aria-label="Lọc khiếu nại">
          <option value="OPEN">Đang mở</option>
          <option value="ALL">Tất cả</option>
        </select>
      </div>
      {complaints.error && <div className="snx-alert snx-alert--error">{complaints.error}</div>}
      {!complaints.error && !list.length && <p className="snx-muted">{complaints.loading ? 'Đang tải…' : scope === 'OPEN' ? 'Không có khiếu nại nào đang chờ.' : 'Chưa có khiếu nại nào.'}</p>}
      {list.length > 0 && (
        <div className="snx-list">
          {list.map((c) => {
            const [label, tone] = COMPLAINT_STATUS[String(c.status).toUpperCase()] || [c.status, 'gray']
            const canAct = String(c.status).toUpperCase() === 'PENDING'
            return (
              <div key={c.id} className="snx-list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
                <div className="snx-row">
                  <strong style={{ fontSize: 14 }}>{c.participant1Name || '—'} vs {c.participant2Name || '—'}</strong>
                  <span className="snx-muted">{[c.tournamentName, c.roundName].filter(Boolean).join(' · ')}</span>
                  <span className="snx-spacer" />
                  <span className={`snx-badge snx-badge--${tone}`}>{label}</span>
                </div>
                <div style={{ fontSize: 13 }}>
                  <strong>{c.reporterName || 'Người chơi'}</strong> · {reasonLabel(c.reason)} · <span className="snx-muted">{formatDateTime(c.createdAt)}</span>
                  {c.winnerName && <span className="snx-muted"> · Kết quả hiện tại: {c.winnerName} thắng</span>}
                </div>
                {c.description && <div style={{ fontSize: 13 }}>{c.description}</div>}
                {c.evidenceImageUrls?.length > 0 && (
                  <div className="snx-row">
                    {c.evidenceImageUrls.map((src) => <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt="Bằng chứng" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }} /></a>)}
                  </div>
                )}
                {c.resolutionNote && <div className="snx-muted" style={{ fontSize: 13 }}>Kết luận: {c.resolutionNote}</div>}
                {canAct && acting?.complaint.id !== c.id && (
                  <div className="snx-row">
                    <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => { setActing({ complaint: c, decision: 'REJECT' }); setNote('') }}>Giữ kết quả</button>
                    <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => { setActing({ complaint: c, decision: 'ACCEPT' }); setNote('') }}>Chấp nhận</button>
                    <button type="button" className="snx-btn snx-btn--primary snx-btn--sm" onClick={() => setScoring(c)}>Sửa tỉ số & đóng</button>
                  </div>
                )}
                {acting?.complaint.id === c.id && (
                  <div className="snx-stack" style={{ gap: 6 }}>
                    <textarea className="snx-input" rows={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)}
                      placeholder={acting.decision === 'REJECT' ? 'Lý do giữ nguyên kết quả (gửi người khiếu nại)' : 'Lý do chấp nhận (gửi người khiếu nại)'} />
                    <div className="snx-row">
                      <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => setActing(null)} disabled={busy}>Thôi</button>
                      <button type="button" className="snx-btn snx-btn--primary snx-btn--sm" onClick={decide} disabled={busy}>{acting.decision === 'REJECT' ? 'Xác nhận giữ kết quả' : 'Xác nhận chấp nhận'}</button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
      {scoring && (
        <MatchScoreModal
          matchId={scoring.matchId}
          title="Sửa tỉ số và đóng khiếu nại"
          submitLabel="Sửa tỉ số & đóng"
          withNote
          onClose={() => setScoring(null)}
          onSubmit={async (score, scoreNote) => {
            await resolveMatchComplaint(scoring.id, { action: 'UPDATE_SCORE', score, note: scoreNote })
            done('Đã sửa tỉ số và đóng khiếu nại. Elo được tính lại sau.')
          }}
        />
      )}
    </>
  )
}

// Thiếu người khi hết hạn đăng ký: BTC chọn hủy / vẫn thi đấu trong 24 giờ (không cho gia hạn đăng ký)
// paysRent: BTC thuê sân (không phải chủ sân) → hủy vì thiếu người được hoàn tiền thuê ca chưa đá tối thiểu 50% (BE 01/12)
function RegistrationDecision({ tournamentId, onDone, paysRent = false }) {
  const rentNote = paysRent ? ' Tiền thuê các ca chưa đá được hoàn theo mốc hủy đặt sân, tối thiểu 50%.' : ''
  const [decision, setDecision] = useState('CONTINUE')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    if (decision === 'CANCEL' && !(await confirmDialog(`Hủy giải và hoàn 100% lệ phí cho người đã đăng ký?${rentNote}`))) return
    setBusy(true)
    try {
      await decideRegistration(tournamentId, { decision, newDeadline: null, reason: reason.trim() || null })
      toast.success('Đã ghi nhận quyết định.')
      onDone()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="snx-alert snx-alert--info" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8, marginBottom: 16 }}>
      <strong>Hết hạn đăng ký nhưng chưa đủ người</strong>
      <span>Chọn trong 24 giờ sau khi nhận thông báo: hủy giải (hoàn 100% lệ phí) hoặc vẫn thi đấu với số người hiện có (cần ≥ 2). Quá 24 giờ hệ thống tự hủy.{rentNote}</span>
      <div className="snx-row">
        <select className="snx-select" style={{ width: 'auto' }} value={decision} onChange={(e) => setDecision(e.target.value)}>
          <option value="CONTINUE">Vẫn thi đấu</option>
          <option value="CANCEL">Hủy giải</option>
        </select>
        <input className="snx-input" style={{ flex: '1 1 160px' }} placeholder="Lý do (không bắt buộc)" value={reason} onChange={(e) => setReason(e.target.value)} />
        <button type="button" className="snx-btn snx-btn--primary snx-btn--sm" disabled={busy} onClick={submit}>Xác nhận</button>
      </div>
    </div>
  )
}

// Quản lý thêm cho giải đang chọn: sửa thông tin, giữ / trả sân, xếp sân, nhân sự, trọng tài, bảng xếp hạng.
// courtOnly: chủ sân xem giải người khác tổ chức tại sân mình, chỉ giữ / trả sân.
export default function TournamentManagePanel({ tournament, child, rounds, facilityId, onChanged, mode = 'owner', courtOnly = false, suggestedMatchMinutes = null }) {
  // Người chơi làm BTC không giữ / trả sân được (court-blocks chỉ dành cho chủ sân / Admin)
  const canBlockCourts = mode !== 'player'
  const [editing, setEditing] = useState(false)
  const [assigning, setAssigning] = useState(null)
  const [rescheduling, setRescheduling] = useState(null)
  const courts = useApi(() => getCourts(facilityId), [facilityId], { enabled: !!facilityId && canBlockCourts, initialData: [] })
  const schedule = useApi(() => getCourtSchedule(tournament.id), [tournament.id])
  const staff = useApi(() => getTournamentStaff(tournament.id), [tournament.id], { enabled: !courtOnly, initialData: [] })
  const referees = (staff.data || []).filter((m) => String(m.role).toUpperCase() === 'REFEREE')
  const [scheduling, setScheduling] = useState(false)
  const [autoOpen, setAutoOpen] = useState(false)
  const childStatus = String(child?.status || '').toUpperCase()
  // Chỉ hỏi quyết định khi đã quá hạn đăng ký mà chưa đủ số người tối thiểu
  // registeredCount: số suất (giải đội = số đội); currentParticipants của giải đội đếm từng người
  const registered = Number(child?.registeredCount ?? child?.currentParticipants ?? child?.totalParticipants ?? 0)
  const shortOfPlayers = !!tournament.registrationDeadline && new Date(tournament.registrationDeadline) < new Date() && registered < Number(child?.minParticipants ?? 4)
  const autoSchedule = async (options) => {
    setScheduling(true)
    try {
      await autoScheduleTournament(child?.id || tournament.id, options)
      toast.success('Đã tự xếp ca và đề xuất trọng tài cho các trận.')
      setAutoOpen(false)
      schedule.refresh()
      onChanged()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setScheduling(false)
    }
  }
  // BE chưa trả trọng tài đã phân của trận: nhớ những gì vừa phân trong phiên này để ô chọn hiện đúng
  const [assigned, setAssigned] = useState({})
  const setOfficial = async (match, staffId) => {
    try {
      await assignMatchOfficials(match.id, staffId ? [staffId] : [])
      setAssigned((prev) => ({ ...prev, [match.id]: staffId }))
      toast.success(staffId ? 'Đã phân trọng tài.' : 'Đã bỏ trọng tài.')
      onChanged()
    } catch (error) {
      toast.error(error.message)
    }
  }
  // Phân ngẫu nhiên: xáo danh sách trọng tài rồi chia đều lần lượt cho các trận chưa có kết quả (ghi đè phân công cũ)
  const [randomizing, setRandomizing] = useState(false)
  const assignRandom = async (targets) => {
    if (!(await confirmDialog(`Phân ngẫu nhiên ${referees.length} trọng tài cho ${targets.length} trận chưa có kết quả? Phân công cũ của các trận này bị thay.`))) return
    const pool = [...referees].sort(() => Math.random() - 0.5)
    setRandomizing(true)
    let ok = 0
    try {
      for (const [index, match] of targets.entries()) {
        const ref = pool.at(index % pool.length)
        const staffId = String(ref.id || ref.staffId)
        await assignMatchOfficials(match.id, [staffId])
        setAssigned((prev) => ({ ...prev, [match.id]: staffId }))
        ok += 1
      }
      toast.success(`Đã phân trọng tài cho ${ok} trận.`)
    } catch (error) {
      toast.error(`${error.message} (đã phân ${ok}/${targets.length} trận)`)
    } finally {
      setRandomizing(false)
      onChanged()
    }
  }
  const status = String(tournament.status || '').toUpperCase()
  const closed = ['CANCELLED', 'FINISHED'].includes(status)
  const matches = (rounds || []).flatMap((round) => round.matches || []).filter((m) => m.id)
  const blocks = schedule.data?.blocks || []
  const scheduled = schedule.data?.matches || []
  const blockedCourtIds = new Set(blocks.map((b) => String(b.courtId)))
  // Sân con của giải: có ca giữ cho giải hoặc đang có trận của giải
  const tournamentCourtIds = [...new Set([...blockedCourtIds, ...scheduled.map((x) => String(x.courtId || '')).filter(Boolean)])]
  // Sân / giờ của trận: sơ đồ chưa có thì lấy từ lịch sân
  const slotOf = (m) => {
    if (m.court) return { court: m.court, time: m.time }
    const s = scheduled.find((x) => String(x.matchId) === String(m.id))
    return s?.courtName ? { court: s.courtName, time: s.startTime } : null
  }

  return (
    <div className="snx-card" style={{ marginBottom: 24 }}>
      <div className="snx-row" style={{ marginBottom: 12 }}>
        <h2 className="snx-card-title">Quản lý giải & lịch sân</h2>
        <span className="snx-spacer" />
        {!closed && !courtOnly && <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => setEditing(true)}><span className="material-symbols-outlined" style={{ fontSize: 18 }}>edit</span>Sửa thông tin giải</button>}
      </div>
      <div className="snx-form-grid" style={{ marginBottom: 16 }}>
        <div><div className="snx-muted">Thi đấu</div><strong>{tournament.startDate ? `${formatDate(tournament.startDate)} – ${formatDate(tournament.endDate)}` : 'Chưa đặt ngày'}</strong></div>
        <div><div className="snx-muted">Hạn đăng ký</div><strong>{tournament.registrationDeadline ? formatDateTime(tournament.registrationDeadline) : '—'}</strong></div>
      </div>

      {!courtOnly && child && childStatus === 'OPEN' && shortOfPlayers && <RegistrationDecision tournamentId={child.id} onDone={onChanged} paysRent={mode === 'player'} />}

      {!closed && canBlockCourts && (
        <>
          <h3 className="snx-card-title" style={{ fontSize: 15, marginBottom: 8 }}>Giữ khung giờ sân cho giải</h3>
          <CourtBlockForm key={tournament.id} tournamentId={tournament.id} courts={courts.data || []} startDate={tournament.startDate} endDate={tournament.endDate} blockedCourtIds={blockedCourtIds} rentedLocked={tournament.isOrganizer === false && String(tournament.approvalStatus || '').toUpperCase() === 'APPROVED'} onDone={schedule.refresh} />
        </>
      )}

      <h3 className="snx-card-title" style={{ fontSize: 15, margin: '18px 0 8px' }}>Lịch sân & lịch thi đấu</h3>
      {schedule.error ? <div className="snx-alert snx-alert--error">{schedule.error}</div> : schedule.loading && !schedule.data
        ? <p className="snx-muted">Đang tải lịch sân…</p>
        : <CourtScheduleView blocks={blocks} scheduled={scheduled} matches={matches} />}

      {!courtOnly && child && matches.length > 0 && (
        <>
          <div className="snx-row" style={{ margin: '18px 0 8px' }}>
            <h3 className="snx-card-title" style={{ fontSize: 15 }}>Xếp sân & trọng tài</h3>
            <span className="snx-spacer" />
            {!closed && referees.length > 0 && (() => {
              const targets = matches.filter((m) => !['FINISHED', 'COMPLETED'].includes(String(m.status).toUpperCase()))
              return targets.length > 0 && <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={randomizing} onClick={() => assignRandom(targets)}>{randomizing ? 'Đang phân…' : 'Phân ngẫu nhiên trọng tài'}</button>
            })()}
            {!closed && <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={scheduling} onClick={() => setAutoOpen(true)}>{scheduling ? 'Đang xếp…' : 'Tự xếp ca + trọng tài'}</button>}
          </div>
          <div className="snx-table-wrap">
            <table className="snx-table">
              <thead><tr><th>Vòng</th><th>Trận</th><th>Sân / giờ</th><th>Trọng tài</th><th /></tr></thead>
              <tbody>
                {matches.map((m) => {
                  const done = ['FINISHED', 'COMPLETED'].includes(String(m.status).toUpperCase())
                  const slot = slotOf(m)
                  return (
                    <tr key={m.id}>
                      <td>{m.roundName || `Vòng ${m.round}`}</td>
                      <td>{m.a?.name || 'Chờ xác định'} vs {m.b?.name || 'Chờ xác định'}</td>
                      <td>{slot ? `${slot.court} • ${formatDateTime(slot.time)}` : <span className="snx-muted">Chưa xếp</span>}</td>
                      <td>
                        {!done && !closed && referees.length > 0 ? (
                          <select className="snx-select" style={{ minWidth: 140 }} value={assigned[m.id] || ''} onChange={(e) => setOfficial(m, e.target.value)} aria-label="Phân trọng tài">
                            <option value="">— Chọn —</option>
                            {referees.map((r) => <option key={r.id || r.staffId} value={r.id || r.staffId}>{r.fullName}</option>)}
                          </select>
                        ) : <span className="snx-muted">{referees.length ? '—' : 'Chưa có trọng tài'}</span>}
                      </td>
                      <td>
                        {!done && !closed && (
                          <div className="snx-row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                            {slot && <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => setRescheduling(m)}>Dời giờ</button>}
                            <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => setAssigning(m)}>{slot ? (tournamentCourtIds.length <= 1 ? 'Đổi ca' : 'Đổi ca / sân') : 'Xếp sân'}</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {!courtOnly && <ComplaintsSection tournamentId={tournament.id} onChanged={onChanged} />}

      {!courtOnly && <StaffSection tournamentId={tournament.id} staff={staff.data || []} onChanged={staff.refresh} closed={closed} />}

      {editing && <EditInfoModal tournament={tournament} isPlayer={mode === 'player'} onClose={() => setEditing(false)} onSaved={onChanged} />}
      {autoOpen && <AutoScheduleModal busy={scheduling} suggestedMinutes={suggestedMatchMinutes} onClose={() => setAutoOpen(false)} onSubmit={autoSchedule} />}
      {rescheduling && (() => {
        const s = scheduled.find((x) => String(x.matchId) === String(rescheduling.id))
        const current = { court: s?.courtName || rescheduling.court, startTime: s?.startTime || rescheduling.time, endTime: s?.endTime }
        return <RescheduleModal match={rescheduling} current={current} onClose={() => setRescheduling(null)} onDone={() => { schedule.refresh(); onChanged() }} />
      })()}
      {assigning && (
        <AssignCourtModal
          match={assigning}
          tournamentId={tournament.id}
          facilityId={facilityId}
          courtIds={tournamentCourtIds}
          currentCourtId={String(scheduled.find((x) => String(x.matchId) === String(assigning.id))?.courtId || '')}
          onClose={() => setAssigning(null)}
          onAssigned={() => { schedule.refresh(); onChanged() }}
        />
      )}
    </div>
  )
}
