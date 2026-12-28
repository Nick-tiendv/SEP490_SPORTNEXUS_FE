// Trung tâm sự cố của BTC: GET /tournaments/{id}/incidents (docs BE FE_LUONG_GIAI_DAU_MOI_DOT_2_5.md mục 7).
// Hệ thống chỉ báo, không tự xử ai thua; sự cố tự đóng khi nguyên nhân hết nên không có nút "đã xong".
// Giữ nguyên thứ tự BE trả (khiếu nại / tỉ số không khớp đang mở lên đầu, rồi mới nhất trước). Nút hiện theo actions[].
import { useState } from 'react'
import { toast } from 'sonner'
import { uncallMatch } from '../../api/tournamentLiveApi.js'
import { confirmDialog } from '../../components/common/confirm.js'
import { formatDateTime, formatTime } from '../shared.js'
import { closeCourtAction, shiftCourtAction } from './courtActions.js'

const TYPES = {
  LATE_CHECKIN: ['Chưa điểm danh', 'amber', 'how_to_reg'],
  COURT_LOST: ['Mất sân', 'red', 'block'],
  OVERRUN: ['Quá giờ', 'amber', 'timer'],
  SCORE_DISPUTE: ['Tỉ số không khớp', 'red', 'scoreboard'],
  COMPLAINT: ['Khiếu nại', 'blue', 'gavel'],
}
const ACTION_LABEL = {
  WALKOVER: 'Xử thắng',
  UNCALL: 'Thu hồi trận',
  RESCHEDULE: 'Dời lịch',
  CLOSE_COURT: 'Ngưng sân',
  SHIFT_COURT: 'Lùi lịch sân',
  ENTER_SCORE: 'Nhập tỉ số',
  RESOLVE_COMPLAINT: 'Xem khiếu nại',
}

const pad = (n) => String(n).padStart(2, '0')
const localInput = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`

// Lùi các trận chưa bắt đầu trên 1 sân ra sau giờ dùng lại; bỏ trống = chờ trận đang đá trên sân xong
export function ShiftCourtModal({ tournamentId, court, onClose, onDone }) {
  const [resumeAt, setResumeAt] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    if (resumeAt && new Date(resumeAt) <= new Date()) { toast.error('Giờ dùng lại sân phải ở tương lai.'); return }
    setBusy(true)
    try {
      const result = await shiftCourtAction(tournamentId, court, resumeAt ? new Date(resumeAt).toISOString() : '')
      onDone(result)
      onClose()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="snx-modal-backdrop" role="presentation">
      <form className="snx-modal" role="dialog" aria-modal="true" aria-labelledby="shift-court-title" onSubmit={submit}>
        <div className="snx-modal-head">
          <div>
            <h2 id="shift-court-title" className="snx-card-title">Lùi lịch trên sân</h2>
            <p className="snx-card-subtitle">{court.courtName || 'Sân'}</p>
          </div>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" onClick={onClose} aria-label="Đóng"><span className="material-symbols-outlined">close</span></button>
        </div>
        <div className="snx-stack" style={{ gap: 12 }}>
          <label className="snx-field">
            <span className="snx-label">Sân dùng lại được từ</span>
            <input className="snx-input" type="datetime-local" min={localInput(new Date())} value={resumeAt} onChange={(e) => setResumeAt(e.target.value)} />
            <span className="snx-muted" style={{ fontSize: 13 }}>Bỏ trống là chờ trận đang đá trên sân xong. Các trận chưa bắt đầu trên sân lùi ra sau giờ này, giữ thứ tự; trận không còn chỗ thì chuyển sân khác. Hai bên được báo đổi lịch.</span>
          </label>
        </div>
        <div className="snx-modal-foot">
          <button type="button" className="snx-btn snx-btn--ghost" onClick={onClose}>Hủy</button>
          <button type="submit" className="snx-btn snx-btn--primary" disabled={busy}>{busy ? 'Đang lùi…' : 'Lùi lịch'}</button>
        </div>
      </form>
    </div>
  )
}

// Kết quả ngưng / lùi sân: các trận đổi lịch (moved[]) và số trận chưa có chỗ (unplaced)
export function CourtChangeResult({ result, onClose }) {
  if (!result) return null
  const moved = result.moved || []
  return (
    <div className={`snx-alert ${result.unplaced > 0 ? 'snx-alert--warning' : 'snx-alert--info'}`} style={{ marginBottom: 12, display: 'block' }}>
      <div className="snx-row">
        <strong>{moved.length ? `${moved.length} trận đổi lịch` : 'Không trận nào đổi lịch'}</strong>
        <span className="snx-spacer" />
        <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon snx-btn--sm" onClick={onClose} aria-label="Ẩn kết quả"><span className="material-symbols-outlined">close</span></button>
      </div>
      {moved.length > 0 && (
        <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 13 }}>
          {moved.map((m) => <li key={m.matchId}>{m.roundName || 'Trận'}: {m.courtName} · {formatDateTime(m.startTime)}{m.endTime ? ` – ${formatTime(m.endTime)}` : ''}</li>)}
        </ul>
      )}
      {result.unplaced > 0 && <div style={{ marginTop: 6, fontSize: 13 }}>{result.unplaced} trận chưa có chỗ: giữ thêm ca sân ở tab Lịch và sân rồi xếp lại.</div>}
    </div>
  )
}

// incidents: { data, error, loading } (màn quản lý tải sẵn để đếm số sự cố trên tab)
// onEnterScore(matchId, { walkover }), onReschedule(matchId), onOpenSchedule(), onOpenComplaints(): các thao tác nằm ở màn khác / hộp thoại sẵn có
// highlightMatchId: trận trong thông báo "Sự cố giải đấu" (có khi chỉ một trận gặp sự cố), làm nổi sự cố của trận đó
export default function IncidentCenter({ tournamentId, incidents, highlightMatchId = '', onRefresh, onEnterScore, onReschedule, onOpenSchedule, onOpenComplaints, onChanged }) {
  const [busy, setBusy] = useState('')
  const [shifting, setShifting] = useState(null)
  const [result, setResult] = useState(null)
  const list = incidents.data || []
  const open = list.filter((item) => !item.resolvedAt)
  const resolved = list.filter((item) => item.resolvedAt)
  const courtOf = (item) => ({ courtId: item.courtId, courtName: item.courtName })

  const afterCourtChange = (data) => {
    if (data) setResult(data)
    onRefresh()
    onChanged()
  }
  const uncall = async (item) => {
    const minutes = await confirmDialog('Thu hồi trận về hàng chờ, trả sân cho trận khác? Nhập số phút không tự gọi lại trận này (0 = gọi lại ngay khi có sân).', {
      title: 'Thu hồi trận', confirmLabel: 'Thu hồi', input: 'Số phút, vd 10',
    })
    if (minutes === false) return
    const value = Number(minutes)
    if (!Number.isInteger(value) || value < 0) { toast.error('Số phút phải là số nguyên không âm.'); return }
    setBusy(item.id)
    try {
      await uncallMatch(item.matchId, value)
      toast.success('Đã thu hồi trận về hàng chờ.')
      onRefresh()
      onChanged()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy('')
    }
  }
  const run = async (item, action) => {
    if (action === 'ENTER_SCORE') return onEnterScore(item.matchId)
    if (action === 'WALKOVER') return onEnterScore(item.matchId, { walkover: true })
    if (action === 'UNCALL') return uncall(item)
    if (action === 'RESCHEDULE') return item.matchId ? onReschedule(item.matchId) : onOpenSchedule()
    if (action === 'SHIFT_COURT') return setShifting(courtOf(item))
    if (action === 'RESOLVE_COMPLAINT') return onOpenComplaints()
    if (action === 'CLOSE_COURT') {
      setBusy(item.id)
      const data = await closeCourtAction(tournamentId, courtOf(item))
      setBusy('')
      if (data) afterCourtChange(data)
    }
  }
  // Sự cố có cả trận lẫn sân nhưng thiếu id thì bỏ nút tương ứng (tránh gọi API với id rỗng)
  const usable = (item, action) => (['CLOSE_COURT', 'SHIFT_COURT'].includes(action) ? !!item.courtId : action === 'RESCHEDULE' || action === 'RESOLVE_COMPLAINT' || !!item.matchId)

  const row = (item) => {
    const [label, tone, icon] = TYPES[String(item.type).toUpperCase()] || [item.type, 'gray', 'report']
    const actions = (item.actions || []).filter((action) => ACTION_LABEL[action] && usable(item, action))
    return (
      <div key={item.id} className="snx-list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6, opacity: item.resolvedAt ? 0.7 : 1, ...(highlightMatchId && item.matchId && String(item.matchId) === String(highlightMatchId) ? { boxShadow: '0 0 0 3px rgba(37, 99, 235, .45)', borderRadius: 10 } : {}) }}>
        <div className="snx-row">
          <span className="material-symbols-outlined" style={{ fontSize: 20 }} aria-hidden="true">{icon}</span>
          <span className={`snx-badge snx-badge--${item.resolvedAt ? 'gray' : tone}`}>{label}</span>
          <span className="snx-muted" style={{ fontSize: 13 }}>{[item.roundName, item.courtName].filter(Boolean).join(' · ')}</span>
          <span className="snx-spacer" />
          <span className="snx-muted" style={{ fontSize: 13 }}>{item.resolvedAt ? `Đã đóng ${formatDateTime(item.resolvedAt)}` : formatDateTime(item.createdAt)}</span>
        </div>
        <div style={{ fontSize: 14 }}>{item.message}</div>
        {actions.length > 0 && (
          <div className="snx-row" style={{ gap: 6 }}>
            {actions.map((action, index) => (
              <button key={action} type="button" disabled={busy === item.id} onClick={() => run(item, action)}
                className={`snx-btn snx-btn--sm ${index === 0 ? 'snx-btn--primary' : 'snx-btn--secondary'}`}>
                {ACTION_LABEL[action]}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <div className="snx-row" style={{ marginBottom: 8 }}>
        <h3 className="snx-card-title" style={{ fontSize: 15 }}>Sự cố đang mở{open.length ? ` (${open.length})` : ''}</h3>
        <span className="snx-spacer" />
        <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" onClick={onRefresh} disabled={incidents.loading}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>refresh</span>Tải lại
        </button>
      </div>
      <p className="snx-muted" style={{ margin: '0 0 10px', fontSize: 13 }}>Hệ thống chỉ báo sự cố, không tự xử thua ai. Sự cố tự đóng khi nguyên nhân hết.</p>
      <CourtChangeResult result={result} onClose={() => setResult(null)} />
      {incidents.error && <div className="snx-alert snx-alert--error">{incidents.error}</div>}
      {!incidents.error && !open.length && <p className="snx-muted">{incidents.loading && !incidents.data ? 'Đang tải…' : 'Không có sự cố nào đang mở.'}</p>}
      {open.length > 0 && <div className="snx-list">{open.map(row)}</div>}
      {resolved.length > 0 && (
        <details style={{ marginTop: 12 }}>
          <summary className="snx-muted" style={{ cursor: 'pointer', fontSize: 13 }}>Sự cố đã đóng gần đây ({resolved.length})</summary>
          <div className="snx-list" style={{ marginTop: 8 }}>{resolved.map(row)}</div>
        </details>
      )}
      {shifting && <ShiftCourtModal tournamentId={tournamentId} court={shifting} onClose={() => setShifting(null)} onDone={afterCourtChange} />}
    </>
  )
}
