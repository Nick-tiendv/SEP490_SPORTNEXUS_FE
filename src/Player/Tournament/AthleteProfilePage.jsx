// Hồ sơ vận động viên /athletes/:userId: Elo cá nhân từng môn của một người (GET /api/v1/ratings/users/{userId}).
// BE yêu cầu đăng nhập (mọi vai trò). Docs BE FE_LUONG_GIAI_DAU_MOI_DOT_2_5.md mục 11.1.
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getUserRatings } from '../../api/festivalApi.js'
import { useAuth } from '../../context/authContext.js'
import { useApi } from '../../hooks/useApi.js'

const RANK_TONE = { 'Kim cương': 'blue', 'Bạch kim': 'blue', 'Vàng': 'amber', 'Bạc': 'gray', 'Đồng': 'amber' }
const initials = (name) => String(name || '?').trim().split(/\s+/).slice(-2).map((word) => word[0]).join('').toUpperCase()

function Profile({ userId }) {
  const profile = useApi(() => getUserRatings(userId), [userId])
  if (profile.error) return <div className="snx-alert snx-alert--error">{profile.error}</div>
  if (!profile.data) return <p className="snx-muted">Đang tải hồ sơ…</p>
  const person = profile.data.data
  const sports = person?.sports || []
  return (
    <>
      <div className="snx-card" style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        {person.avatarUrl
          ? <img src={person.avatarUrl} alt="" width={64} height={64} style={{ borderRadius: '50%', objectFit: 'cover' }} />
          : <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: 64, height: 64, borderRadius: '50%', background: '#dcfce7', color: '#166534', fontWeight: 800, fontSize: 22 }}>{initials(person.fullName)}</span>}
        <div>
          <h2 className="snx-card-title" style={{ fontSize: 20 }}>{person.fullName}</h2>
          <p className="snx-muted" style={{ margin: '2px 0 0', fontSize: 13 }}>Elo cá nhân theo từng môn, môn Elo cao nhất đứng trước.</p>
        </div>
      </div>
      {!sports.length
        ? <div className="snx-empty"><span className="material-symbols-outlined">military_tech</span>{profile.data.message}</div>
        : (
          <div className="snx-stats snx-stats--lg">
            {sports.map((sport) => (
              <div key={sport.sportCategoryId} className="snx-stat">
                <div className="snx-stat-label">{sport.sportName || 'Môn thể thao'}</div>
                <div className="snx-stat-value">{sport.rating}{sport.isProvisional && <span className="snx-muted" style={{ fontSize: 13, fontWeight: 600 }}> (tạm tính)</span>}</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginTop: 6 }}>
                  {sport.rank && <span className={`snx-badge snx-badge--${RANK_TONE[sport.rank] || 'gray'}`}>{sport.rank}</span>}
                  <span className="snx-muted" style={{ fontSize: 13 }}>{sport.ratedMatches} trận tính Elo</span>
                </div>
                <div className="snx-stat-sub">{sport.position == null ? 'Chưa có hạng' : `Hạng ${sport.position} / ${sport.totalRanked}`}</div>
              </div>
            ))}
          </div>
        )}
    </>
  )
}

export default function AthleteProfilePage() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  return (
    <div className="snx-page" style={{ maxWidth: 960, margin: '0 auto', padding: '24px 16px' }}>
      <div className="snx-page-header">
        <div>
          <span className="snx-page-eyebrow">SportNexus</span>
          <h1 className="snx-page-title">Hồ sơ vận động viên</h1>
        </div>
        <button type="button" className="snx-btn snx-btn--ghost" onClick={() => navigate(-1)}>Quay lại</button>
      </div>
      {isAuthenticated
        ? <Profile key={userId} userId={userId} />
        : <div className="snx-empty"><span className="material-symbols-outlined">lock</span>Đăng nhập để xem hồ sơ vận động viên. <Link to="/login">Đăng nhập</Link></div>}
    </div>
  )
}
