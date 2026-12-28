import { Link, Outlet, useLocation } from 'react-router-dom'
import { useState, useEffect, useCallback } from 'react'
import { getMyFacilities, getMyProfile, getMyWallet, logout as logoutApi } from '../../api/owner'
import { useAuth } from '../../context/authContext.js'
import { AppFooter, AppSidebar, AppTopbar, SidebarNav, UserMenu } from '../../components/layout/AppShell.jsx'
import NotificationBell from '../../Player/Layout/NotificationBell.jsx'
import FloatingMascot from '../../components/mascot/FloatingMascot.jsx'
import TetFlowers from '../../components/tetFlowers/TetFlowers.jsx'
import TetFlowersButton from '../../components/tetFlowers/TetFlowersButton.jsx'
import { useTetFlowers } from '../../components/tetFlowers/useTetFlowers.js'
import { useLiveRefresh } from '../../hooks/useLiveRefresh.js'
import { useRules } from '../../hooks/useRules.js'
import { formatHours } from '../../utils/systemRules.js'
import { FACILITY_STORAGE_KEY } from './ownerContext.js'

const SIDEBAR_COLLAPSED_KEY = 'snx_owner_sidebar_collapsed'

const toFacilitySummary = (raw) => {
  const courts = Array.isArray(raw.courts) ? raw.courts : []
  return {
    id: String(raw.id),
    name: raw.name || '—',
    address: raw.address || '',
    approvalStatus: String(raw.approvalStatus || '').toUpperCase(),
    isLocked: raw.isLocked === true,
    // Tạm ngưng do khiếu nại quá hạn phản hồi (BE: isSuspended), khác khóa của Admin (isLocked)
    isSuspended: raw.isSuspended === true,
    courtCount: courts.length,
    activeCourtCount: courts.filter((court) => String(court.status).toUpperCase() === 'ACTIVE').length,
    sportCount: new Set(courts.map((court) => court.categoryId)).size,
  }
}

const fetchFacilities = async () => (await getMyFacilities()).map(toFacilitySummary)

const readSavedFacilityId = () => {
  try { return localStorage.getItem(FACILITY_STORAGE_KEY) } catch { return null }
}

// Vận hành hằng ngày / Cơ sở & sân / Kinh doanh & khách hàng
const operationItems = [
  { label: 'Trang chủ', path: '/owner/dashboard', icon: 'home', description: 'Tình hình sân trong ngày' },
  { label: 'Lịch đặt sân', path: '/owner/schedule', icon: 'calendar_month', description: 'Lưới lịch theo ngày, khách vãng lai' },
  { label: 'Đơn đặt sân', path: '/owner/bookings', icon: 'receipt_long', description: 'Danh sách & chi tiết đơn' },
  { label: 'Quét QR check-in', path: '/owner/check-qr', icon: 'qr_code_scanner', description: 'Xác nhận khách vào sân' },
]
const facilityItems = [
  { label: 'Cơ sở của tôi', path: '/owner/facilities', icon: 'domain', description: 'Thông tin, ảnh, tiện ích' },
  { label: 'Sân & giá', path: '/owner/courts', icon: 'sports_tennis', description: 'Sân con, giá chuẩn, giờ mở cửa' },
  { label: 'Ca sân', path: '/owner/slots', icon: 'event_repeat', description: 'Sinh ca, khóa / mở, đổi giá' },
]
const businessItems = [
  { label: 'Thống kê', path: '/owner/statistics', icon: 'monitoring', description: 'Doanh thu, lấp đầy, so sánh kỳ' },
  { label: 'Giải đấu', path: '/owner/tournament', icon: 'emoji_events', description: 'Tạo giải, bốc thăm, xếp sân' },
  { label: 'Quảng bá', path: '/owner/promotions', icon: 'campaign', description: 'Gói đẩy tin' },
  { label: 'Shop tại sân', path: '/owner/shop', icon: 'storefront', description: 'Sản phẩm & đơn đặt trước' },
  { label: 'Đánh giá', path: '/owner/reviews', icon: 'reviews', description: 'Phản hồi đánh giá của khách' },
  { label: 'Khiếu nại', path: '/owner/reports', icon: 'report', description: 'Giải trình, hoàn tiền' },
  { label: 'Doanh thu & rút tiền', path: '/owner/settlement', icon: 'account_balance_wallet', description: 'Doanh thu & quyết toán' },
]

export default function CourtOwnerLayout() {
  const rules = useRules()
  const location = useLocation()
  const [profile, setProfile] = useState(null)
  const [wallet, setWallet] = useState(null)
  const [facilities, setFacilities] = useState([])
  const [facilityId, setFacilityId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const { logout } = useAuth()
  const tetFlowers = useTetFlowers()

  const applyFacilities = useCallback((list) => {
    setFacilities(list)
    setFacilityId((current) => {
      if (list.some((item) => item.id === current)) return current
      const saved = readSavedFacilityId()
      // Ưu tiên cơ sở đã chọn trước đó, rồi đến cơ sở đã có sân.
      return list.find((item) => item.id === saved)?.id || list.find((item) => item.courtCount > 0)?.id || list[0]?.id || ''
    })
    return list
  }, [])

  const refreshProfile = useCallback(() => getMyProfile().then((data) => { setProfile(data); return data }), [])
  const refreshWallet = useCallback(() => getMyWallet().then((data) => { setWallet(data); return data }), [])
  // Có giao dịch mới (đặt sân, hoàn tiền…), quay lại tab → cập nhật số dư và điểm Fair Play trên thanh trên cùng
  // (hủy đơn của khách dưới mốc hủy muộn bị trừ điểm Fair Play)
  useLiveRefresh(() => {
    refreshWallet().catch(() => {})
    refreshProfile().catch(() => {})
  })
  // Tải lại danh sách cơ sở (gồm số sân) — gọi sau khi thêm / đổi trạng thái sân.
  const refreshFacilities = useCallback(() => fetchFacilities().then(applyFacilities), [applyFacilities])

  const selectFacility = useCallback((id) => {
    setFacilityId(id)
    try { localStorage.setItem(FACILITY_STORAGE_KEY, id) } catch { /* bỏ qua */ }
  }, [])

  useEffect(() => {
    let cancelled = false
    // Hồ sơ và ví lỗi thì chỉ hiện "—", không chặn trang; lỗi danh sách cơ sở mới báo cho trang con.
    getMyProfile().then((data) => !cancelled && setProfile(data)).catch(() => {})
    getMyWallet().then((data) => !cancelled && setWallet(data)).catch(() => {})
    fetchFacilities()
      .then((list) => !cancelled && applyFacilities(list))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [applyFacilities])

  const facility = facilities.find((item) => item.id === facilityId) || null
  // Chủ sân bị Admin khóa (GET /api/auth/me: isActive = false): vẫn đăng nhập, vận hành đơn đã có (quét QR, điểm danh,
  // kết thúc ca); không tạo cơ sở / giải mới, không rút tiền, không nhận đơn mới (cả khách vãng lai).
  const ownerLocked = profile?.isActive === false
  const outletContext = { profile, wallet, facilities, facilityId, facility, selectFacility, refreshProfile, refreshWallet, refreshFacilities, loading, error, ownerLocked }

  const formatVND = (num) => (num === null || num === undefined ? '—' : new Intl.NumberFormat('vi-VN').format(num) + ' Điểm')
  const displayName = profile?.fullName || profile?.username || 'Chủ sân'

  // Xác định tiêu đề hiển thị trên header tương ứng với trang
  const PAGE_TITLES = [
    ['/owner/profile', 'Hồ sơ chủ sân'],
    ['/owner/facilities', 'Cơ sở của tôi'],
    ['/owner/courts', 'Sân & giá'],
    ['/owner/slots', 'Ca sân'],
    ['/owner/check-qr', 'Quét QR check-in'],
    ['/owner/schedule', 'Lịch đặt sân'],
    ['/owner/bookings', 'Đơn đặt sân'],
    ['/owner/tournament', 'Giải đấu'],
    ['/owner/promotions', 'Quảng bá'],
    ['/owner/reviews', 'Đánh giá'],
    ['/owner/reports', 'Khiếu nại'],
    ['/owner/settlement', 'Doanh thu & rút tiền'],
  ]
  const getCurrentPageTitle = () => ({ title: PAGE_TITLES.find(([prefix]) => location.pathname.startsWith(prefix))?.[1] || 'Trang chủ' })

  const pageInfo = getCurrentPageTitle()
  const [mobileOpen, setMobileOpen] = useState(false)
  // Thu gọn sidebar (màn hình rộng): nhớ lựa chọn cho lần sau, giống khu Người chơi
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1')
  const toggleSidebar = () => setSidebarCollapsed((value) => !value)
  useEffect(() => {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, sidebarCollapsed ? '1' : '0')
  }, [sidebarCollapsed])
  const closeMenu = useCallback(() => setMobileOpen(false), [])
  const handleLogout = () => {
    logoutApi().catch(() => {})
    logout()
  }

  return (
    // Ảnh nền thể thao phủ lớp trắng xanh mờ (giống khu Người chơi)
    <div className={`snx-calm-bg sport-animated-bg snx-owner-bg${sidebarCollapsed ? ' snx-sidebar-collapsed' : ''}`}>
      {tetFlowers.inSeason && tetFlowers.settings.on && (
        <TetFlowers type={tetFlowers.settings.type} density={tetFlowers.settings.density} />
      )}
      <AppSidebar homeTo="/owner/dashboard" roleLabel="Chủ sân" open={mobileOpen} onClose={closeMenu} collapsed={sidebarCollapsed} onToggleCollapse={toggleSidebar}>
        {/* Cơ sở đang quản lý */}
        <div className="snx-owner-facility">
          <div className="snx-owner-facility-label">Cơ sở đang quản lý</div>
          {facilities.length > 1 ? (
            <select value={facilityId} onChange={(e) => selectFacility(e.target.value)} title="Đổi cơ sở đang quản lý">
              {facilities.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}{item.approvalStatus === 'PENDING' ? ' (Chờ duyệt)' : item.approvalStatus === 'REJECTED' ? ' (Bị từ chối)' : ''}
                </option>
              ))}
            </select>
          ) : (
            <div className="snx-owner-facility-name">{loading ? 'Đang tải...' : facility?.name || 'Chưa có cơ sở'}</div>
          )}
          <div className="snx-owner-facility-meta">
            <span className={facility?.activeCourtCount ? 'is-on' : ''} />
            {facility ? `${facility.sportCount} khu vực • ${facility.activeCourtCount}/${facility.courtCount} sân hoạt động` : '0 sân'}
          </div>
        </div>
        <SidebarNav title="Vận hành" items={operationItems} />
        <SidebarNav title="Cơ sở & sân" items={facilityItems} />
        <SidebarNav title="Kinh doanh" items={businessItems} />
      </AppSidebar>

      <div className="snx-workspace">
        <AppTopbar
          onMenu={() => setMobileOpen(true)}
          rootLabel="Chủ sân"
          rootTo="/owner/dashboard"
          title={pageInfo.title}
          actions={(
            <>
              {tetFlowers.inSeason && <TetFlowersButton settings={tetFlowers.settings} onChange={tetFlowers.update} />}
              <Link to="/owner/settlement" className="snx-pill" title="Báo cáo doanh thu & rút tiền">
                <span className="material-symbols-outlined">account_balance_wallet</span>
                <span><span className="snx-pill-label">Số dư khả dụng</span><span className="snx-pill-value">{formatVND(wallet?.availableBalance ?? wallet?.balance)}</span></span>
              </Link>
              <span className="snx-pill snx-pill--warning snx-hide-sm" title="Tiền đang tạm giữ">
                <span className="material-symbols-outlined">lock_clock</span>
                <span><span className="snx-pill-label">Đang tạm giữ</span><span className="snx-pill-value">{formatVND(wallet?.frozenBalance)}</span></span>
              </span>
              <NotificationBell linkable={false} ownerBookingLinks />
              <UserMenu name={displayName} subtitle={profile?.fairPlayScore != null ? `Chủ cơ sở · Fair Play ${profile.fairPlayScore}` : 'Chủ cơ sở'} avatarUrl={profile?.avatarUrl} profileTo="/owner/profile" onLogout={handleLogout} />
            </>
          )}
        />
        <main className="snx-main">
          {ownerLocked && (
            <div className="snx-alert snx-alert--error" role="alert" style={{ marginBottom: 12, fontWeight: 600, position: 'sticky', top: 0, zIndex: 5 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>lock</span>
              <span>Tài khoản chủ sân đang bị Quản trị viên khóa: các cơ sở tạm ngừng nhận đặt sân mới, không tạo được cơ sở / giải đấu mới và không rút tiền được. Bạn vẫn vận hành được các đơn đã có (quét QR, điểm danh, kết thúc ca).</span>
            </div>
          )}
          {facilities.filter((item) => item.isSuspended).map((item) => (
            <div key={item.id} className="snx-alert snx-alert--error" role="alert" style={{ marginBottom: 12, fontWeight: 600 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>gpp_maybe</span>
              <span>
                {facilities.length > 1 ? `${item.name}: ` : ''}Cơ sở bị Tạm Ngưng do có Khiếu nại quá hạn {formatHours(rules.FacilitySuspensionOwnerResponseHours)}. Vui lòng phản hồi Admin để được mở lại.{' '}
                <Link to="/owner/reports" style={{ textDecoration: 'underline' }}>Xem khiếu nại</Link>
              </span>
            </div>
          ))}
          <Outlet context={outletContext} />
        </main>
        <AppFooter />
      </div>
      <FloatingMascot />
    </div>
  )
}
