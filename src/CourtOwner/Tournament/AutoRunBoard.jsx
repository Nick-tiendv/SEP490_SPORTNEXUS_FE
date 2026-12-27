// Bảng điều phối sân (Auto-Run) khi giải đang diễn ra: sân nào trống, trận nào gọi tiếp, giờ xong dự kiến.
// GET / PUT /tournaments/{id}/auto-run, POST /matches/{id}/call | uncall | start (docs BE FE_LUONG_GIAI_DAU_MOI_DOT_2_5.md mục 4).
// Giữ nguyên thứ tự hàng chờ BE trả. "Còn bao lâu" tính theo serverTime của BE, không theo đồng hồ máy.
// Tải lại khi có matchCalled / matchStarted / courtFreed / matchSuggested, dự phòng mỗi 30 giây.
// highlightMatchId: trận trong thông báo "Đề xuất gọi trận" (?matchId=), làm nổi và cuộn tới trận đó.
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useApi } from '../../hooks/useApi.js'
import { getAutoRunBoard, setAutoRun } from '../../api/tournamentOpsApi.js'
import { callMatch, startMatch, uncallMatch } from '../../api/tournamentLiveApi.js'
import { watchTournament } from '../../api/realtimeHub.js'
import { confirmDialog } from '../../components/common/confirm.js'
import LiveScorer from '../../components/tournament/LiveScorer.jsx'
import { getCourtSchedule } from '../../api/owner'
import { closeCourtAction, reopenCourtAction } from './courtActions.js'
import { CourtChangeResult, ShiftCourtModal } from './IncidentCenter.jsx'
import { formatTime } from '../shared.js'
import { MATCH_MINUTES_MAX, MATCH_MINUTES_MIN } from './tournamentRules.js'

const MODES = [
  ['AUTO', 'Tự động gọi trận', 'Có sân trống là hệ thống tự gọi trận kế tiếp.'],
  ['SUGGEST', 'Đề xuất, tôi bấm gọi', 'Hệ thống đề xuất trận cho sân trống, Ban tổ chức bấm gọi.'],
  ['MANUAL', 'Tự chọn trận', 'Ban tổ chức tự chọn trận trong hàng chờ rồi gọi.'],
  ['OFF', 'Tắt', 'Không điều phối, trận đá theo lịch đã xếp.'],
]
const REFRESH_EVENTS = ['matchCalled', 'matchStarted', 'courtFreed', 'matchSuggested']

// Số phút từ serverTime tới value
const minutesFrom = (value, serverTime) => (value && serverTime ? Math.round((Date.parse(value) - Date.parse(serverTime)) / 60000) : null)
const versus = (item) => `${item?.player1 || 'Chờ xác định'} vs ${item?.player2 || 'Chờ xác định'}`
const delayText = (minutes) => (minutes == null ? '' : minutes > 0 ? `trễ ${minutes} phút` : minutes < 0 ? `sớm ${-minutes} phút` : 'đúng lịch')

// onChanged: sau khi chốt kết quả bằng ghi điểm trực tiếp, để màn quản lý tải lại sơ đồ
// onCourtsChanged: sau khi ngưng / lùi / dùng lại sân, để màn quản lý tải lại sự cố
export default function AutoRunBoard({ tournamentId, groupStagePending = false, highlightMatchId = '', onEnterScore, onChanged, onCourtsChanged }) {
  const board = useApi(() => getAutoRunBoard(tournamentId), [tournamentId], { enabled: Boolean(tournamentId) })
  const { refresh } = board
  const data = board.data
  const [form, setForm] = useState(null) // { mode, matchMinutes } đang sửa; null = theo dữ liệu BE
  const [busy, setBusy] = useState('')
  const [picked, setPicked] = useState({}) // matchId → courtId chọn trong hàng chờ ('' = hệ thống chọn)
  const [liveId, setLiveId] = useState(null) // trận đang mở màn ghi điểm trực tiếp
  const [shifting, setShifting] = useState(null) // sân đang mở hộp lùi lịch
  const [courtResult, setCourtResult] = useState(null) // moved[] / unplaced của lần ngưng / lùi sân gần nhất
  const [reopenId, setReopenId] = useState('')
  // Sân của giải theo lịch sân: BE bỏ sân đã ngưng khỏi bảng và không trả danh sách sân ngưng,
  // nên sân còn giờ giữ mà không có trên bảng được đưa vào ô Dùng lại sân
  const schedule = useApi(() => getCourtSchedule(tournamentId), [tournamentId], { enabled: Boolean(tournamentId) })
  const scrolledTo = useRef('')

  useEffect(() => {
    const handlers = Object.fromEntries(REFRESH_EVENTS.map((name) => [name, refresh]))
    const stop = watchTournament(tournamentId, handlers, { onReconnected: refresh })
    const timer = setInterval(refresh, 30000)
    return () => { stop(); clearInterval(timer) }
  }, [tournamentId, refresh])

  // Cuộn tới trận được đề xuất một lần sau khi bảng tải xong
  useEffect(() => {
    if (!highlightMatchId || !data || scrolledTo.current === highlightMatchId) return
    const element = document.querySelector(`[data-match-id="${CSS.escape(String(highlightMatchId))}"]`)
    if (!element) return
    scrolledTo.current = highlightMatchId
    element.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [highlightMatchId, data])

  const run = async (key, action, success) => {
    setBusy(key)
    try {
      const result = await action()
      toast.success(typeof success === 'function' ? success(result) : success)
      refresh()
      return true
    } catch (error) {
      toast.error(error?.message || 'Không thực hiện được.')
      if (error?.status === 409) refresh()
      return false
    } finally {
      setBusy('')
    }
  }

  const mode = form?.mode ?? data?.mode ?? 'OFF'
  const matchMinutes = form?.matchMinutes ?? String(data?.matchMinutes || '')
  const saveMode = async (event) => {
    event.preventDefault()
    const minutes = Number(matchMinutes)
    if (mode !== 'OFF' && !(minutes >= MATCH_MINUTES_MIN && minutes <= MATCH_MINUTES_MAX)) {
      toast.error(`Số phút mỗi trận phải từ ${MATCH_MINUTES_MIN} đến ${MATCH_MINUTES_MAX}.`)
      return
    }
    // message của BE nói rõ chế độ vừa bật
    const ok = await run('mode', () => setAutoRun(tournamentId, { mode, matchMinutes: minutes || undefined }), (result) => result?.message || 'Đã lưu chế độ điều phối.')
    if (ok) setForm(null)
  }
  const call = (matchId, courtId) => run(`call:${matchId}`, () => callMatch(matchId, courtId), (result) => result?.message || 'Đã gọi trận ra sân. Hai bên nhận thông báo mời ra sân.')
  const start = (matchId) => run(`start:${matchId}`, () => startMatch(matchId), 'Trận đã bắt đầu.')
  const uncall = async (matchId) => {
    const value = await confirmDialog('Đưa trận về hàng chờ. Trong bao nhiêu phút hệ thống không tự gọi lại trận này?', { title: 'Thu hồi trận', confirmLabel: 'Thu hồi', input: 'Số phút, ví dụ 15' })
    if (value === false) return
    const minutes = Number(value)
    if (!Number.isInteger(minutes) || minutes < 0) { toast.error('Nhập số phút là số nguyên không âm.'); return }
    run(`uncall:${matchId}`, () => uncallMatch(matchId, minutes), 'Đã đưa trận về hàng chờ.')
  }

  const afterCourtChange = (result) => {
    if (result) setCourtResult(result)
    refresh()
    onChanged?.()
    onCourtsChanged?.()
  }
  const closeCourt = async (court) => {
    setBusy(`close:${court.courtId}`)
    const result = await closeCourtAction(tournamentId, court)
    setBusy('')
    if (result) afterCourtChange(result)
  }
  const reopenCourt = async (court) => {
    setBusy(`reopen:${court.courtId}`)
    const ok = await reopenCourtAction(tournamentId, court)
    setBusy('')
    if (ok) { setReopenId(''); afterCourtChange(null) }
  }

  if (board.loading && !data) return <div className="snx-card"><p className="snx-muted" style={{ margin: 0 }}>Đang tải bảng điều phối…</p></div>
  if (board.error && !data) return <div className="snx-card"><div className="snx-alert snx-alert--error">{board.error}</div></div>
  if (!data) return null

  const courts = data.courts || []
  const queue = data.queue || []
  const freeCourts = courts.filter((court) => String(court.state).toUpperCase() === 'FREE')
  const queueItem = (id) => queue.find((item) => String(item.matchId) === String(id))
  const off = String(data.mode || 'OFF').toUpperCase() === 'OFF'
  const isHighlight = (id) => !!highlightMatchId && String(id) === String(highlightMatchId)
  const ring = '0 0 0 3px rgba(37, 99, 235, .45)'
  // Trận được đề xuất đã được gọi / đã đá: không còn trong hàng chờ
  const highlightGone = !!highlightMatchId && !queueItem(highlightMatchId) && !courts.some((court) => String(court.match?.matchId) === String(highlightMatchId))
  const onBoard = new Set(courts.map((court) => String(court.courtId)))
  const hiddenCourts = [...new Map((schedule.data?.blocks || [])
    .filter((b) => b.courtId && !onBoard.has(String(b.courtId)) && Date.parse(b.endTime) > Date.parse(data.serverTime))
    .map((b) => [String(b.courtId), { courtId: b.courtId, courtName: b.courtName }])).values()]

  return (
    <div className="snx-stack" style={{ gap: 16, marginBottom: 24 }}>
      {/* Thanh trên cùng: chế độ, số phút mỗi trận, giờ xong */}
      <form className="snx-card" onSubmit={saveMode}>
        <div className="snx-row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <label className="snx-field" style={{ minWidth: 200 }}>Chế độ điều phối
            <select className="snx-select" value={mode} onChange={(e) => setForm({ mode: e.target.value, matchMinutes })}>
              {MODES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label className="snx-field" style={{ width: 150 }}>Phút mỗi trận
            <input className="snx-input" type="number" min={MATCH_MINUTES_MIN} max={MATCH_MINUTES_MAX} value={matchMinutes} onChange={(e) => setForm({ mode, matchMinutes: e.target.value })} />
          </label>
          <button type="submit" className="snx-btn snx-btn--primary" disabled={!form || busy === 'mode'}>{busy === 'mode' ? 'Đang lưu…' : 'Lưu'}</button>
          <span className="snx-spacer" />
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: 13 }}>
            <div><div className="snx-muted">Xong theo lịch</div><strong>{data.plannedFinish ? formatTime(data.plannedFinish) : '—'}</strong></div>
            <div><div className="snx-muted">Xong dự kiến</div><strong>{data.predictedFinish ? formatTime(data.predictedFinish) : '—'}</strong>{data.delayMinutes != null && <span style={{ marginLeft: 6, color: data.delayMinutes > 0 ? '#b45309' : '#15803d', fontWeight: 600 }}>({delayText(data.delayMinutes)})</span>}</div>
            <div><div className="snx-muted">Còn lại</div><strong>{data.remainingMatches ?? 0} trận</strong></div>
          </div>
        </div>
        <p className="snx-muted" style={{ margin: '10px 0 0', fontSize: 13 }}>
          {MODES.find(([key]) => key === mode)?.[2]} Sân chỉ được tính là trống khi trận trên sân <strong>đã có tỉ số</strong>: quên nhập tỉ số thì trận sau không được gọi.
          {groupStagePending && ' Giờ xong dự kiến chưa tính vòng loại trực tiếp cho tới khi vòng bảng xong.'}
        </p>
      </form>

      {data.unplacedMatches > 0 && (
        <div className="snx-alert snx-alert--warning">
          Còn {data.unplacedMatches} trận không đủ giờ sân đã giữ để đá. Giữ thêm ca sân ở tab "Lịch và sân".
        </div>
      )}
      {off && <div className="snx-alert snx-alert--info">Điều phối đang tắt. Chọn một chế độ rồi bấm Lưu để gọi trận từ bảng này.</div>}

      {highlightGone && <div className="snx-alert snx-alert--info">Trận được đề xuất trong thông báo không còn trong hàng chờ: đã được gọi hoặc đã có kết quả.</div>}

      {/* Lưới sân */}
      <div className="snx-card">
        <h3 className="snx-card-title" style={{ fontSize: 15, marginBottom: 10 }}>Sân ({courts.length})</h3>
        <CourtChangeResult result={courtResult} onClose={() => setCourtResult(null)} />
        {courts.length === 0 ? <p className="snx-muted" style={{ margin: 0 }}>Giải chưa có sân nào đang giữ.</p> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: 12 }}>
            {courts.map((court) => {
              const state = String(court.state).toUpperCase()
              const match = court.match
              const live = String(match?.liveState || '').toUpperCase()
              const freeIn = minutesFrom(court.expectedFreeAt, data.serverTime)
              const suggested = court.suggestedMatchId && queueItem(court.suggestedMatchId)
              const tone = state === 'FREE' ? { border: '#bbf7d0', bg: '#f0fdf4', label: 'Trống', color: '#15803d' }
                : state === 'BUSY' ? { border: '#fde68a', bg: '#fffbeb', label: live === 'IN_PLAY' ? 'Đang đá' : 'Đã gọi', color: '#b45309' }
                  : { border: '#e2e8f0', bg: '#f1f5f9', label: 'Ngưng', color: '#64748b' }
              return (
                <div key={court.courtId} data-match-id={state === 'FREE' ? suggested?.matchId : match?.matchId} style={{ padding: 12, borderRadius: 12, border: `1.5px solid ${tone.border}`, background: tone.bg, display: 'flex', flexDirection: 'column', gap: 6, boxShadow: isHighlight(state === 'FREE' ? suggested?.matchId : match?.matchId) ? ring : undefined }}>
                  <div className="snx-row"><strong>{court.courtName}</strong><span className="snx-spacer" /><span style={{ fontSize: 13, fontWeight: 700, color: tone.color }}>{tone.label}</span></div>
                  {state === 'BUSY' && match && (
                    <>
                      <div style={{ fontSize: 14 }}>{versus(match)}</div>
                      <div className="snx-muted" style={{ fontSize: 13 }}>
                        {match.roundName}{court.expectedFreeAt && ` · trống khoảng ${formatTime(court.expectedFreeAt)}${freeIn > 0 ? ` (còn ${freeIn} phút)` : ''}`}
                      </div>
                      <div className="snx-row" style={{ gap: 6, flexWrap: 'wrap' }}>
                        {live === 'CALLED' && <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={!!busy} onClick={() => start(match.matchId)}>Bắt đầu</button>}
                        {live === 'CALLED' && <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" disabled={!!busy} onClick={() => uncall(match.matchId)}>Thu hồi</button>}
                        <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => setLiveId(match.matchId)}>Ghi điểm trực tiếp</button>
                        <button type="button" className="snx-btn snx-btn--primary snx-btn--sm" onClick={() => onEnterScore?.(match.matchId)}>Nhập tỉ số</button>
                      </div>
                    </>
                  )}
                  {state === 'FREE' && (suggested
                    ? (
                      <>
                        <div className="snx-muted" style={{ fontSize: 13 }}>Đề xuất: {suggested.roundName} · {versus(suggested)}</div>
                        <button type="button" className="snx-btn snx-btn--primary snx-btn--sm" style={{ alignSelf: 'flex-start' }} disabled={!!busy} onClick={() => call(suggested.matchId, court.courtId)}>Gọi trận này</button>
                      </>
                    )
                    : <div className="snx-muted" style={{ fontSize: 13 }}>Chưa có trận đề xuất.</div>)}
                  {state === 'CLOSED' && court.reason && <div className="snx-muted" style={{ fontSize: 13 }}>{court.reason}</div>}
                  {/* Sự cố sân: lùi các trận trên sân / ngưng sân, chuyển trận sang sân khác */}
                  <div className="snx-row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 'auto', paddingTop: 4 }}>
                    <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" disabled={!!busy} onClick={() => setShifting(court)}>Lùi lịch</button>
                    <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" style={{ color: '#b91c1c' }} disabled={!!busy} onClick={() => closeCourt(court)}>Ngưng sân</button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
        {hiddenCourts.length > 0 && (
          <div className="snx-row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            <span className="snx-muted" style={{ fontSize: 13 }}>Sân của giải không có trên bảng (đã ngưng hoặc hết giờ giữ):</span>
            <select className="snx-select" style={{ width: 'auto' }} aria-label="Sân dùng lại" value={reopenId} onChange={(e) => setReopenId(e.target.value)}>
              <option value="">Chọn sân</option>
              {hiddenCourts.map((court) => <option key={court.courtId} value={court.courtId}>{court.courtName}</option>)}
            </select>
            <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={!reopenId || !!busy}
              onClick={() => reopenCourt(hiddenCourts.find((court) => String(court.courtId) === reopenId))}>Dùng lại sân</button>
          </div>
        )}
      </div>

      {/* Hàng chờ: đúng thứ tự BE sẽ gọi */}
      <div className="snx-card">
        <h3 className="snx-card-title" style={{ fontSize: 15, marginBottom: 10 }}>Hàng chờ ({queue.length})</h3>
        {queue.length === 0 ? <p className="snx-muted" style={{ margin: 0 }}>Không còn trận nào đủ 2 bên đang chờ gọi.</p> : (
          <div className="snx-list">
            {queue.map((item, index) => (
              <div key={item.matchId} data-match-id={item.matchId} className="snx-list-item" style={{ alignItems: 'flex-start', opacity: item.ready ? 1 : 0.6, boxShadow: isHighlight(item.matchId) ? ring : undefined, borderRadius: isHighlight(item.matchId) ? 10 : undefined }}>
                <strong style={{ minWidth: 24, fontSize: 14 }}>{index + 1}</strong>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ fontSize: 14 }}>{versus(item)}</strong>
                  <div className="snx-muted" style={{ fontSize: 13 }}>
                    {[item.roundName, item.courtName, item.predictedStart && `dự kiến ${formatTime(item.predictedStart)}`, item.delayMinutes ? delayText(item.delayMinutes) : ''].filter(Boolean).join(' · ')}
                  </div>
                  {!item.ready && item.reason && <div style={{ fontSize: 13, color: '#b45309' }}>{item.reason}{item.readyAt ? ` (sẵn sàng lúc ${formatTime(item.readyAt)})` : ''}</div>}
                </div>
                {!off && (
                  <div className="snx-row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                    <select className="snx-select" style={{ width: 'auto' }} aria-label="Sân gọi trận" value={picked[item.matchId] ?? ''} onChange={(e) => setPicked({ ...picked, [item.matchId]: e.target.value })}>
                      <option value="">Hệ thống chọn sân</option>
                      {freeCourts.map((court) => <option key={court.courtId} value={court.courtId}>{court.courtName}</option>)}
                    </select>
                    <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={!!busy} onClick={() => call(item.matchId, picked[item.matchId] || undefined)}>Gọi</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      {shifting && <ShiftCourtModal tournamentId={tournamentId} court={shifting} onClose={() => setShifting(null)} onDone={afterCourtChange} />}
      {liveId && <LiveScorer matchId={liveId} onClose={() => { setLiveId(null); refresh(); onChanged?.() }} onFinished={() => { refresh(); onChanged?.() }} />}
    </div>
  )
}
