// Trang xem trực tiếp CÔNG KHAI (nằm ngoài ProtectedRoute, khách chưa đăng nhập xem được): /live và /live/:tournamentId.
// GET /tournaments/live: các trận đang đá hoặc vừa gọi của giải công khai. Kênh /hubs/live (không cần token):
// liveScore thay nguyên thẻ cùng matchId (nội dung giống hệt API), matchCalled / matchStarted thì tải lại danh sách.
// Trận xong giữ thẻ vài phút với kết quả rồi bỏ. Mất kết nối rồi nối lại: tải lại API vì sự kiện lỡ không gửi lại.
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getLiveMatches } from '../../api/tournamentLiveApi.js'
import { watchPublicTournament } from '../../api/realtimeHub.js'
import { useAuth } from '../../context/authContext.js'
import '../../components/tournament/live.css'

const KEEP_FINISHED_MS = 5 * 60 * 1000
const REFRESH_MS = 30000
const sameId = (a, b) => String(a ?? '').toLowerCase() === String(b ?? '').toLowerCase()
const isFinished = (item) => String(item?.status || '').toUpperCase() === 'FINISHED'

function LiveCard({ item }) {
  const state = String(item.liveState || '').toUpperCase()
  const sets = String(item.scoringMode).toUpperCase() === 'SETS'
  const periods = (item.periods || []).filter((period) => !period.isTiebreak)
  const current = periods.at(-1)
  const done = isFinished(item)
  return (
    <article className="snx-card snx-live-card">
      <div className="snx-row" style={{ alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0 }}>
          <strong style={{ display: 'block', fontSize: 14 }}>{item.tournamentName}</strong>
          <span className="snx-muted" style={{ fontSize: 13 }}>{[item.roundName, item.courtName].filter(Boolean).join(' · ')}</span>
        </div>
        <span className="snx-spacer" />
        {done ? <span className="snx-badge snx-badge--gray">Đã kết thúc</span>
          : state === 'IN_PLAY' ? <span className="snx-live-dot">Đang đá</span>
            : <span className="snx-badge snx-badge--blue">Sắp bắt đầu</span>}
      </div>
      {[1, 2].map((side) => (
        <div key={side} className={`snx-live-line${done && item.winnerSide === side ? ' is-win' : ''}`}>
          <strong>{item[`player${side}`] || 'Chờ xác định'}</strong>
          <strong>{side === 1 ? item.score1 : item.score2}</strong>
        </div>
      ))}
      {periods.length > 0 && (
        <div className="snx-muted" style={{ fontSize: 13 }}>
          {sets && !done && current ? `${item.periodLabel} ${item.currentPeriod}: ${current.scoreP1}-${current.scoreP2} · ` : ''}
          {periods.map((period) => `${period.scoreP1}-${period.scoreP2}`).join(', ')}
        </div>
      )}
    </article>
  )
}

export default function LiveMatches() {
  const { tournamentId } = useParams()
  const { isAuthenticated } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [denied, setDenied] = useState(false)

  const load = useCallback(async () => {
    try {
      const list = (await getLiveMatches(tournamentId)) || []
      const now = Date.now()
      // Trận vừa xong không còn trong API: giữ thẻ kết quả tới hết hạn
      setItems((prev) => [...list, ...prev.filter((item) => item.keepUntil > now && !list.some((fresh) => sameId(fresh.matchId, item.matchId)))])
      setError('')
    } catch (err) {
      setError(err?.message || 'Không tải được các trận trực tiếp.')
    } finally {
      setLoading(false)
    }
  }, [tournamentId])

  useEffect(() => {
    Promise.resolve().then(load)
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  // Theo dõi các giải đang hiện (hoặc giải trên địa chỉ trang)
  const watchKey = tournamentId ? String(tournamentId) : [...new Set(items.map((item) => String(item.tournamentId)))].sort().join(',')
  useEffect(() => {
    const ids = watchKey ? watchKey.split(',') : []
    const onScore = (event) => setItems((prev) => prev.map((item) => (sameId(item.matchId, event?.matchId)
      ? { ...event, keepUntil: isFinished(event) ? Date.now() + KEEP_FINISHED_MS : undefined }
      : item)))
    const stops = ids.map((id) => watchPublicTournament(id, { liveScore: onScore, matchCalled: load, matchStarted: load }, {
      onReconnected: load,
      onDenied: () => { if (tournamentId) setDenied(true) },
    }))
    return () => stops.forEach((stop) => stop())
  }, [watchKey, tournamentId, load])

  // Thẻ trận đã xong quá hạn được bỏ ở lần tải lại kế tiếp (load lọc theo keepUntil)
  const visible = items

  return (
    <div className="snx-page" style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 16px' }}>
      <div className="snx-page-header">
        <div>
          <span className="snx-page-eyebrow">SportNexus</span>
          <h1 className="snx-page-title">Tỉ số trực tiếp</h1>
          <p className="snx-page-subtitle">{tournamentId ? 'Các trận đang đá và sắp bắt đầu của giải.' : 'Các trận đang đá và sắp bắt đầu của mọi giải công khai.'} Tỉ số tự cập nhật.</p>
        </div>
        <div className="snx-row" style={{ gap: 8 }}>
          {tournamentId && <Link className="snx-btn snx-btn--secondary" to="/live">Tất cả giải</Link>}
          <Link className="snx-btn snx-btn--ghost" to={isAuthenticated ? '/tournament' : '/login'}>{isAuthenticated ? 'Về trang giải đấu' : 'Đăng nhập'}</Link>
        </div>
      </div>
      {denied && <div className="snx-alert snx-alert--info" style={{ marginBottom: 16 }}>Giải này không công khai nên không xem trực tiếp được.</div>}
      {error && <div className="snx-alert snx-alert--error" style={{ marginBottom: 16 }}>{error}</div>}
      {loading && !items.length ? <p className="snx-muted">Đang tải…</p> : visible.length === 0 ? (
        !error && <div className="snx-empty"><span className="material-symbols-outlined">sports_score</span>Hiện không có trận nào đang diễn ra.</div>
      ) : (
        <div className="snx-live-grid">
          {visible.map((item) => <LiveCard key={item.matchId} item={item} />)}
        </div>
      )}
    </div>
  )
}
