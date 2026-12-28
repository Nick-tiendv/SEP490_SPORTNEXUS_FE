// Trang công khai /festivals: các ngày hội đa môn (GET /api/v1/festivals, khách chỉ thấy ngày hội có giải công khai).
// Người chơi / chủ sân đã đăng nhập: thêm khối "Ngày hội tôi tổ chức" (GET /festivals/mine) và nút tạo ngày hội.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getFestivals, getMyFestivals } from '../../api/festivalApi.js'
import { roleDestination } from '../../Auth/roleRoutes.js'
import { useAuth } from '../../context/authContext.js'
import { formatDate } from '../../CourtOwner/shared.js'
import { useApi } from '../../hooks/useApi.js'
import FestivalFormModal from './FestivalFormModal.jsx'

const dateRange = (start, end) => (start || end ? `${start ? formatDate(start) : '…'} – ${end ? formatDate(end) : '…'}` : 'Chưa có ngày')

function FestivalCards({ items, empty }) {
  if (!items.length) return <p className="snx-muted" style={{ margin: 0, fontSize: 13 }}>{empty}</p>
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: 14 }}>
      {items.map((item) => (
        <Link key={item.id} to={`/festivals/${encodeURIComponent(item.id)}`} className="snx-card" style={{ display: 'block', padding: 0, overflow: 'hidden', textDecoration: 'none', color: 'inherit' }}>
          {item.imageUrl
            ? <img src={item.imageUrl} alt="" style={{ display: 'block', width: '100%', height: 130, objectFit: 'cover' }} />
            : <div aria-hidden="true" style={{ display: 'grid', placeItems: 'center', height: 130, background: 'linear-gradient(135deg, #dcfce7, #e0f2fe)' }}><span className="material-symbols-outlined" style={{ fontSize: 40, color: '#15803d' }}>emoji_events</span></div>}
          <div style={{ padding: '12px 14px' }}>
            <strong style={{ display: 'block', fontSize: 15 }}>{item.name}</strong>
            <span className="snx-muted" style={{ display: 'block', fontSize: 13, marginTop: 4 }}>{dateRange(item.startDate, item.endDate)}</span>
            <span className="snx-muted" style={{ display: 'block', fontSize: 13 }}>{item.organizerName} · {item.tournaments} giải</span>
          </div>
        </Link>
      ))}
    </div>
  )
}

export default function FestivalList() {
  const navigate = useNavigate()
  const { isAuthenticated, role } = useAuth()
  // Tạo ngày hội: chủ sân và người chơi (BE [Authorize(Roles = "Owner,Player")])
  const canOrganize = isAuthenticated && !/admin/i.test(String(role || ''))
  const festivals = useApi(() => getFestivals(), [], { initialData: [] })
  const mine = useApi(() => getMyFestivals(), [], { initialData: [], enabled: canOrganize })
  const [creating, setCreating] = useState(false)
  const home = isAuthenticated ? roleDestination(role) || '/' : '/login'

  return (
    <div className="snx-page" style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 16px' }}>
      <div className="snx-page-header">
        <div>
          <span className="snx-page-eyebrow">SportNexus</span>
          <h1 className="snx-page-title">Ngày hội đa môn</h1>
          <p className="snx-page-subtitle">Mỗi ngày hội gồm nhiều giải của cùng một Ban tổ chức, có bảng tổng sắp huy chương theo đơn vị.</p>
        </div>
        <div className="snx-row" style={{ gap: 8 }}>
          {canOrganize && <button type="button" className="snx-btn snx-btn--primary" onClick={() => setCreating(true)}><span className="material-symbols-outlined">add_circle</span>Tạo ngày hội</button>}
          <Link className="snx-btn snx-btn--ghost" to={home}>{isAuthenticated ? 'Về trang chủ' : 'Đăng nhập'}</Link>
        </div>
      </div>

      {canOrganize && (
        <section className="snx-card" style={{ marginBottom: 18 }}>
          <h2 className="snx-card-title" style={{ fontSize: 16, marginBottom: 10 }}>Ngày hội tôi tổ chức</h2>
          {mine.error
            ? <div className="snx-alert snx-alert--error">{mine.error}</div>
            : <FestivalCards items={mine.data || []} empty={mine.loading ? 'Đang tải…' : 'Bạn chưa tổ chức ngày hội nào.'} />}
        </section>
      )}

      <section className="snx-card">
        <h2 className="snx-card-title" style={{ fontSize: 16, marginBottom: 10 }}>Tất cả ngày hội</h2>
        {festivals.error
          ? <div className="snx-alert snx-alert--error">{festivals.error}</div>
          : <FestivalCards items={festivals.data || []} empty={festivals.loading ? 'Đang tải…' : 'Chưa có ngày hội nào.'} />}
      </section>

      {creating && <FestivalFormModal onClose={() => setCreating(false)} onSaved={(id) => { setCreating(false); if (id) navigate(`/festivals/${encodeURIComponent(id)}`); else mine.refresh() }} />}
    </div>
  )
}
