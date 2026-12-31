import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../../hooks/useApi.js'
import { useRules } from '../../hooks/useRules.js'
import { getPublicSports } from '../../api/auth/authApi.js'
import { getLeaderboard, getMyRatings, myPositionText } from '../../api/player/ratingApi.js'

// Bảng xếp hạng Elo theo môn: GET /api/v1/ratings/leaderboard?sportCategoryId&ratingType=PERSONAL|TEAM
// (không còn SINGLES / DOUBLES). Dùng chung cho người chơi và Admin.
// Cột "#" lấy theo position của BE (cùng Elo và cùng số trận thì cùng hạng), không theo số thứ tự dòng.
// showMine: người chơi xem thì ghim dòng thứ hạng của mình (GET /api/v1/ratings/me) cuối bảng.
const RANK_TONE = { 'Kim cương': 'blue', 'Bạch kim': 'blue', 'Vàng': 'amber', 'Bạc': 'gray', 'Đồng': 'amber' }
const TOP_COLORS = { 1: '#F59E0B', 2: '#94A3B8', 3: '#B45309' }
const PAGE_SIZE = 20

export default function EloLeaderboard({ initialSportId = '', title = 'Bảng xếp hạng Elo', showMine = false }) {
  const { EloLeaderboardMinMatches: minMatches } = useRules()
  const mine = useApi(getMyRatings, [], { enabled: showMine, initialData: [] })
  const sports = useApi(getPublicSports, [], { initialData: [] })
  const [sportId, setSportId] = useState(initialSportId)
  const [ratingType, setRatingType] = useState('PERSONAL')
  const [page, setPage] = useState(1)
  const activeSport = sportId || sports.data?.[0]?.id || ''
  const board = useApi(() => getLeaderboard({ sportCategoryId: activeSport, ratingType, page, pageSize: PAGE_SIZE }), [activeSport, ratingType, page], { enabled: Boolean(activeSport), initialData: { items: [], total: 0, totalPages: 0 } })
  const items = board.data?.items || []
  const totalPages = Math.max(1, board.data?.totalPages || 1)
  const myRows = (mine.data || []).filter((r) => String(r.sportCategoryId) === String(activeSport)
    && (String(r.ratingType).toUpperCase() === 'TEAM') === (ratingType === 'TEAM'))

  return (
    <section className="snx-card" style={{ padding: 16 }}>
      <div className="snx-row" style={{ gap: 8 }}>
        <h2 className="snx-card-title" style={{ fontSize: 16 }}>{title}</h2>
        <span className="snx-spacer" />
        <select className="snx-select" style={{ width: 'auto' }} value={activeSport} onChange={(e) => { setSportId(e.target.value); setPage(1) }} aria-label="Môn">
          {(sports.data || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <div className="snx-tabs" role="tablist" aria-label="Loại Elo">
          {[['PERSONAL', 'Cá nhân'], ['TEAM', 'Đội']].map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={ratingType === key} className={`snx-tab ${ratingType === key ? 'active' : ''}`} onClick={() => { setRatingType(key); setPage(1) }}>{label}</button>
          ))}
        </div>
      </div>
      {board.error && <div className="snx-alert snx-alert--error" style={{ marginTop: 10 }}>{board.error}</div>}
      <div className="snx-table-wrap" style={{ marginTop: 10 }}>
        <table className="snx-table">
          <thead><tr><th>#</th><th>{ratingType === 'TEAM' ? 'Đội' : 'Người chơi'}</th><th>Elo</th><th>Hạng</th><th>Trận giải</th></tr></thead>
          <tbody>
            {items.map((r, index) => (
              <tr key={r.ownerId || index}>
                <td>
                  {TOP_COLORS[r.position]
                    ? <strong style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: '50%', background: TOP_COLORS[r.position], color: '#fff' }}>{r.position}</strong>
                    : (r.position ?? '—')}
                </td>
                {/* Elo cá nhân: bấm tên mở hồ sơ vận động viên (Elo các môn) */}
                <td><strong>{ratingType !== 'TEAM' && r.ownerId ? <Link to={`/athletes/${encodeURIComponent(r.ownerId)}`}>{r.ownerName || '—'}</Link> : (r.ownerName || '—')}</strong></td>
                <td><strong>{r.rating}</strong>{r.isProvisional && <span className="snx-muted"> (tạm tính)</span>}</td>
                <td><span className={`snx-badge snx-badge--${RANK_TONE[r.rank] || 'gray'}`}>{r.rank || '—'}</span></td>
                <td>{r.ratedMatches ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!board.loading && !items.length && <p className="snx-muted" style={{ padding: 12 }}>Chưa có ai trên bảng xếp hạng môn này.</p>}
        {board.loading && <p className="snx-muted" style={{ padding: 12 }}>Đang tải…</p>}
      </div>
      {showMine && !mine.loading && !mine.error && (ratingType === 'TEAM' ? myRows : [myRows[0] || null]).map((r, i) => (
        <div key={r?.ownerId || i} className="snx-row" style={{ marginTop: 8, padding: '10px 12px', borderRadius: 10, background: '#F0FDF4', border: '1px solid #BBF7D0', gap: 6 }}>
          <strong>{ratingType === 'TEAM' ? (r.ownerName || 'Đội của bạn') : 'Bạn'}:</strong>
          <span>{myPositionText(r)}</span>
        </div>
      ))}
      {totalPages > 1 && (
        <div className="snx-row" style={{ justifyContent: 'center', marginTop: 8 }}>
          <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</button>
          <span className="snx-muted">Trang {page} / {totalPages}</span>
          <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Sau</button>
        </div>
      )}
      <p className="snx-muted" style={{ marginTop: 8 }}>Cần ít nhất {minMatches} trận giải để có tên trên bảng. Elo sau trận giải được cập nhật sau 15 – 20 phút (chờ hết hạn khiếu nại).</p>
    </section>
  )
}
