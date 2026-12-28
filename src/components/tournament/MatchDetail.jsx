// Chi tiết 1 trận cho người chơi (GET /api/v1/matches/{id}): % thắng theo Elo, tỉ số, tỉ số hai bên tự báo (scoreReports[]),
// nút báo / xác nhận / phản đối tỉ số (theo cờ canReportScore, canRespondScore của BE, FE không tự tính) và khiếu nại kết quả.
// Tự tải lại khi có thông báo về đúng trận này (phản đối / hết hạn không đổi trạng thái trận nên không có statusChanged)
// và khi trận / giải đổi trạng thái (statusChanged của giải).
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useApi } from '../../hooks/useApi.js'
import { getMatch } from '../../api/player/tournamentApi.js'
import { confirmMatchScore, disputeMatchScore, reportMatchScore } from '../../api/tournamentLiveApi.js'
import { onHubEvent, watchTournament } from '../../api/realtimeHub.js'
import { confirmDialog } from '../common/confirm.js'
import MatchScoreModal from '../common/MatchScoreModal.jsx'
import ReportModal from '../common/ReportModal.jsx'
import RefereeRating from './RefereeRating.jsx'
import WinChanceBar from './WinChanceBar.jsx'

const TIEBREAK_SET = 99
const sameId = (a, b) => Boolean(a) && String(a).toLowerCase() === String(b ?? '').toLowerCase()
const dateTime = (value) => (value ? new Date(value).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '—')
const scoreText = (scores = []) => {
  const sets = scores.filter((s) => !s.isTiebreak && s.setNumber !== TIEBREAK_SET).map((s) => `${s.scoreP1}-${s.scoreP2}`).join(', ')
  const shootout = scores.find((s) => s.isTiebreak || s.setNumber === TIEBREAK_SET)
  return [sets, shootout && `luân lưu ${shootout.scoreP1}-${shootout.scoreP2}`].filter(Boolean).join(' · ')
}
const countdown = (deadline, now) => {
  const left = Math.max(0, Math.floor((Date.parse(deadline) - now) / 1000))
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
}

function ScoreReport({ report, match, now }) {
  const sender = sameId(report.participantId, match.participant1Id) ? match.participant1Name : sameId(report.participantId, match.participant2Id) ? match.participant2Name : 'Một bên'
  const status = String(report.status).toUpperCase()
  const expired = status === 'PENDING' && Date.parse(report.confirmDeadline) <= now
  return (
    <div style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
      <div><strong>{sender}</strong> báo: <strong>{scoreText(report.scores) || '—'}</strong></div>
      <div className="snx-muted" style={{ fontSize: 13, marginTop: 2 }}>
        {status === 'PENDING' && (expired ? 'Đã hết hạn xác nhận, hệ thống đang chốt kết quả…' : `Chờ đối thủ xác nhận, còn ${countdown(report.confirmDeadline, now)}`)}
        {status === 'EXPIRED' && 'Đối thủ không trả lời, chờ Ban tổ chức chốt.'}
        {status === 'DISPUTED' && <>Hai bên không khớp, chờ Ban tổ chức chốt.{report.disputeReason && <> Lý do phản đối: {report.disputeReason}</>}</>}
      </div>
    </div>
  )
}

export default function MatchDetail({ matchId, onClose, onChanged }) {
  const match = useApi(() => getMatch(matchId), [matchId], { enabled: Boolean(matchId) })
  const m = match.data
  const { refresh } = match
  const reload = () => { refresh(); onChanged?.() }
  const [reporting, setReporting] = useState(false)
  const [disputing, setDisputing] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [complaining, setComplaining] = useState(false)

  // Đếm ngược tới confirmDeadline khi còn tỉ số chờ xác nhận
  const reports = m?.scoreReports || []
  const hasPending = reports.some((r) => String(r.status).toUpperCase() === 'PENDING')
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!hasPending) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [hasPending])

  // Thông báo về đúng trận này (đối thủ báo / phản đối tỉ số, hết hạn xác nhận...)
  useEffect(() => onHubEvent('notificationReceived', (n) => { if (sameId(n?.matchId, matchId)) refresh() }, { onReconnected: refresh }), [matchId, refresh])
  // Trận sang PENDING_CONFIRM / FINISHED
  const tournamentId = m?.tournamentId
  useEffect(() => watchTournament(tournamentId, { statusChanged: refresh }), [tournamentId, refresh])

  const act = async (action, success) => {
    setBusy(true)
    try {
      await action()
      toast.success(success)
      setDisputing(false)
      setReason('')
      reload()
    } catch (error) {
      if (error?.status === 409) {
        toast.warning(`${error.message} Trận vừa được tải lại.`)
        reload()
      } else {
        toast.error(error?.message || 'Không thực hiện được.')
      }
    } finally {
      setBusy(false)
    }
  }
  const confirmScore = async () => {
    if (!(await confirmDialog('Xác nhận tỉ số đối thủ đã báo? Kết quả được chốt ngay và không sửa được, chỉ còn cách khiếu nại.'))) return
    act(() => confirmMatchScore(matchId), 'Đã xác nhận tỉ số. Trận đã có kết quả.')
  }
  const submitDispute = (event) => {
    event.preventDefault()
    if (!reason.trim()) { toast.error('Nhập lý do phản đối.'); return }
    act(() => disputeMatchScore(matchId, reason.trim()), 'Đã gửi phản đối. Ban tổ chức sẽ chốt tỉ số.')
  }

  if (!matchId) return null
  const isDraw = String(m?.resultType || '').toUpperCase() === 'DRAW'
  const winner = m?.winnerId ? (sameId(m.winnerId, m.participant1Id) ? 'a' : sameId(m.winnerId, m.participant2Id) ? 'b' : '') : ''

  return (
    <section className="snx-card snx-stack" style={{ padding: 16, gap: 10 }}>
      <div className="snx-row"><strong>{m?.roundName || 'Trận đấu'}</strong><span className="snx-spacer" />{onClose && <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" onClick={onClose}>Đóng</button>}</div>
      {match.loading && !m && <p className="snx-muted" style={{ margin: 0 }}>Đang tải trận đấu…</p>}
      {match.error && <div className="snx-alert snx-alert--error">{match.error}</div>}
      {m && (
        <>
          <p style={{ margin: 0, fontSize: 15 }}>
            <strong>{m.participant1Name || 'Chờ xác định'}</strong> <span className="snx-muted">vs</span> <strong>{m.participant2Name || 'Chờ xác định'}</strong>
          </p>
          <p className="snx-muted" style={{ margin: 0 }}>{[m.facilityName, m.courtName].filter(Boolean).join(' · ') || 'Chưa xếp sân'} · {dateTime(m.startTime)}</p>
          <WinChanceBar prediction={m.prediction} nameA={m.participant1Name || 'Bên 1'} nameB={m.participant2Name || 'Bên 2'} winner={winner} />
          {m.scores?.length > 0 && <p style={{ margin: 0 }}>Tỉ số: <strong>{scoreText(m.scores)}</strong></p>}
          {isDraw
            ? <p style={{ margin: 0, fontSize: 14 }}><strong>Hòa</strong></p>
            : m.winnerName && <p style={{ margin: 0, fontSize: 14 }}>Thắng: <strong>{m.winnerName}</strong>{m.resultType === 'WALKOVER' ? ' (xử thắng)' : m.resultType === 'RETIRED' ? ' (đối thủ bỏ cuộc)' : ''}</p>}

          {reports.length > 0 && (
            <div className="snx-stack" style={{ gap: 8 }}>
              <strong style={{ fontSize: 14 }}>Tỉ số hai bên báo</strong>
              {reports.map((report) => <ScoreReport key={report.id} report={report} match={m} now={now} />)}
            </div>
          )}

          {(m.canReportScore || m.canRespondScore) && (
            <div className="snx-row" style={{ gap: 8, flexWrap: 'wrap' }}>
              {m.canRespondScore && <button type="button" className="snx-btn snx-btn--primary snx-btn--sm" disabled={busy} onClick={confirmScore}>Xác nhận tỉ số</button>}
              {m.canRespondScore && !disputing && <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={busy} onClick={() => setDisputing(true)}>Phản đối</button>}
              {m.canReportScore && <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={busy} onClick={() => setReporting(true)}>{m.canRespondScore ? 'Báo tỉ số khác' : reports.length ? 'Gửi lại tỉ số' : 'Báo tỉ số'}</button>}
            </div>
          )}
          {m.canRespondScore && m.canReportScore && <small className="snx-muted">Báo tỉ số khác: trùng tỉ số đối thủ thì chốt luôn, khác thì chuyển Ban tổ chức.</small>}
          {disputing && (
            <form onSubmit={submitDispute} className="snx-stack" style={{ gap: 8 }}>
              <label className="snx-field">Lý do phản đối
                <textarea className="snx-input" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ví dụ: Set 2 là 21-19, không phải 19-21." />
              </label>
              <div className="snx-row" style={{ gap: 8 }}>
                <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" onClick={() => { setDisputing(false); setReason('') }}>Thôi</button>
                <button type="submit" className="snx-btn snx-btn--danger snx-btn--sm" disabled={busy}>Gửi phản đối</button>
              </div>
            </form>
          )}

          {(m.winnerName || isDraw) && (
            <div className="snx-row">
              <span className="snx-muted">Kết quả sai? Khiếu nại trong 15 phút sau khi có kết quả.</span>
              <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" onClick={() => setComplaining(true)}>Khiếu nại kết quả</button>
            </div>
          )}
          {/* Trận đã xong: người thi đấu chấm trọng tài (BE quyết ai được chấm và hạn chấm) */}
          {String(m.status || '').toUpperCase() === 'FINISHED' && <RefereeRating matchId={m.id || matchId} />}
        </>
      )}
      {reporting && (
        <MatchScoreModal
          matchId={matchId}
          title="Báo tỉ số trận đấu"
          submitLabel="Gửi tỉ số"
          selfReport
          onClose={() => setReporting(false)}
          onSubmit={async (payload) => {
            await reportMatchScore(matchId, payload)
            toast.success('Đã gửi tỉ số. Chờ đối thủ xác nhận.')
            setReporting(false)
            reload()
          }}
        />
      )}
      {complaining && m && (
        <ReportModal targetType="MATCH" targetObjectId={m.id || matchId} subject={`${m.participant1Name || '—'} vs ${m.participant2Name || '—'}`} onClose={() => setComplaining(false)} />
      )}
    </section>
  )
}
