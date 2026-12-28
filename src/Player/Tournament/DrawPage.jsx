// Trang công khai /draw/:tournamentId: biên bản bốc thăm của giải (khách chưa đăng nhập xem được giải công khai).
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../context/authContext.js'
import DrawRecord from '../../components/tournament/DrawRecord.jsx'

export default function DrawPage() {
  const { tournamentId } = useParams()
  const { isAuthenticated } = useAuth()
  return (
    <div className="snx-page" style={{ maxWidth: 960, margin: '0 auto', padding: '24px 16px' }}>
      <div className="snx-page-header">
        <div>
          <span className="snx-page-eyebrow">SportNexus</span>
          <h1 className="snx-page-title">Biên bản bốc thăm</h1>
          <p className="snx-page-subtitle">Mã công bố trước khi bốc và chuỗi bí mật công bố sau khi bốc giúp mọi người tự kiểm tra Ban tổ chức không sửa kết quả.</p>
        </div>
        <Link className="snx-btn snx-btn--ghost" to={isAuthenticated ? '/tournament' : '/login'}>{isAuthenticated ? 'Về trang giải đấu' : 'Đăng nhập'}</Link>
      </div>
      <div className="snx-card">
        <DrawRecord tournamentId={tournamentId} />
      </div>
    </div>
  )
}
