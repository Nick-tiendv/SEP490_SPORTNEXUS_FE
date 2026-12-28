import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import AdminSidebar from './AdminSidebar.jsx'
import AdminHeader from './AdminHeader.jsx'
import { AppFooter } from '../../components/layout/AppShell.jsx'
import TetFlowers from '../../components/tetFlowers/TetFlowers.jsx'
import { useTetFlowers } from '../../components/tetFlowers/useTetFlowers.js'
import { getMyAccount } from '../../api/admin/accountApi.js'
import { getAdminDashboard } from '../../api/admin/dashboardApi.js'
import { listAdminTournaments } from '../../api/admin/tournamentApi.js'
import { lastDaysRange, toApiDate } from '../Dashboard/dashboardData.js'
// Shared Admin design system: tokens → shell & layout → components. Page CSS loads after these.
import '../styles/admin-theme.css'
import '../styles/admin-layout.css'
import '../styles/admin-components.css'
import '../styles/admin-patterns.css'

const COLLAPSE_KEY = 'snx_admin_sidebar_collapsed'

export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  // Thu gọn sidebar thành cột biểu tượng (màn hình rộng); nhớ lựa chọn cho lần sau.
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(COLLAPSE_KEY) === '1' } catch { return false }
  })
  const toggleCollapsed = () => setCollapsed(value => {
    const next = !value
    try { localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0') } catch { /* bỏ qua khi trình duyệt chặn lưu */ }
    return next
  })
  const [profile, setProfile] = useState(null)
  const [badges, setBadges] = useState({})
  const { pathname } = useLocation()
  const tetFlowers = useTetFlowers()

  useEffect(() => {
    document.body.classList.add('sn-admin-active')
    return () => document.body.classList.remove('sn-admin-active')
  }, [])

  useEffect(() => {
    let cancelled = false
    getMyAccount().then(account => !cancelled && setProfile(account)).catch(() => {})
    return () => { cancelled = true }
  }, [])
  // Số mục chờ xử lý trên menu (dashboard.pending); tải lại khi chuyển trang để cập nhật sau khi duyệt.
  // Lần đầu dùng cùng khoảng 30 ngày với biểu đồ Tổng quan để dùng chung request (cache trong dashboardApi).
  const firstBadgeLoad = useRef(true)
  useEffect(() => {
    let cancelled = false
    const { from, to } = lastDaysRange(30)
    getAdminDashboard({ fromDate: toApiDate(from), toDate: toApiDate(to) }, { fresh: !firstBadgeLoad.current })
      .then(({ pending }) => !cancelled && setBadges(prev => ({ ...prev, ...pending }))).catch(() => {})
    // dashboard.pending chưa có giải chờ duyệt: đếm riêng qua danh sách giải (approvalStatus=PENDING)
    listAdminTournaments({ approvalStatus: 'PENDING', page: 1, pageSize: 1 })
      .then(({ total }) => !cancelled && setBadges(prev => ({ ...prev, tournamentApprovals: total || 0 }))).catch(() => {})
    firstBadgeLoad.current = false
    return () => { cancelled = true }
  }, [pathname])

  return (
    <div className={`sn-admin${collapsed ? ' is-collapsed' : ''}`}>
      {tetFlowers.inSeason && tetFlowers.settings.on && (
        <TetFlowers type={tetFlowers.settings.type} density={tetFlowers.settings.density} />
      )}
      <AdminSidebar open={menuOpen} onClose={() => setMenuOpen(false)} profile={profile} badges={badges} collapsed={collapsed} onToggleCollapse={toggleCollapsed} />
      {menuOpen && <button className="admin-menu-overlay" aria-label="Đóng điều hướng" onClick={() => setMenuOpen(false)} />}
      <div className="admin-workspace">
        <AdminHeader onMenuToggle={() => setMenuOpen(open => !open)} profile={profile} badges={badges} tetFlowers={tetFlowers} />
        <main className="admin-main"><Outlet context={{ profile }} /></main>
        <AppFooter />
      </div>
    </div>
  )
}
