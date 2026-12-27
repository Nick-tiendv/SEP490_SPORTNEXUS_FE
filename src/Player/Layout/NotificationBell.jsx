import { useState, useEffect, useRef, useCallback } from 'react'
import { toast } from 'sonner'
import { confirmDialog } from '../../components/common/confirm.js'
import { useNavigate } from 'react-router-dom'
import {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  deleteReadNotifications,
  getNotificationSettings,
  updateNotificationSettings,
} from '../../api/player/notificationApi.js'
import { registerDeviceToken, unregisterDeviceToken } from '../../api/player/notificationApi.js'
import { NOTIFICATIONS_SYNCED_EVENT, OPEN_NOTIFICATIONS_EVENT } from '../../components/mascot/mascotEvents.js'
import { LIVE_REFRESH_EVENT } from '../../hooks/useLiveRefresh.js'
import { onHubEvent } from '../../api/realtimeHub.js'

// Icon / màu theo loại thông báo
const TYPE_STYLES = {
  booking: { icon: 'sports_tennis', color: '#15803D', bg: '#EAF7EE', link: '/qr-pass?view=ticket', linkText: 'Xem vé QR Pass' },
  checkin: { icon: 'qr_code_scanner', color: '#16A34A', bg: '#DCFCE7', link: '/qr-pass?view=ticket', linkText: 'Mở mã QR Check-in' },
  transaction: { icon: 'receipt_long', color: '#0284C7', bg: '#E0F2FE', link: '/wallet', linkText: 'Xem ví Escrow' },
  payment: { icon: 'receipt_long', color: '#0284C7', bg: '#E0F2FE', link: '/wallet', linkText: 'Xem ví Escrow' },
  wallet: { icon: 'account_balance_wallet', color: '#15803D', bg: '#EAF7EE', link: '/wallet', linkText: 'Xem ví Escrow' },
  lfg: { icon: 'groups', color: '#DB2777', bg: '#FCE7F3', link: '/community', linkText: 'Xem kèo' },
  tournament: { icon: 'emoji_events', color: '#CA8A04', bg: '#FEF9C3', link: '/tournament', linkText: 'Xem giải đấu' },
  review: { icon: 'star', color: '#EA580C', bg: '#FFEDD5', link: '/post-match-rating', linkText: 'Xem chi tiết' },
  feedback: { icon: 'star', color: '#EA580C', bg: '#FFEDD5', link: '/post-match-rating', linkText: 'Xem chi tiết' },
  rating: { icon: 'star', color: '#EA580C', bg: '#FFEDD5', link: '/post-match-rating', linkText: 'Xem chi tiết' },
  team: { icon: 'groups', color: '#0EA5E9', bg: '#E0F2FE', link: '/tournament', linkText: 'Xem chi tiết' },
  community: { icon: 'forum', color: '#DB2777', bg: '#FCE7F3', link: '/community', linkText: 'Xem bảng tin' },
  report: { icon: 'flag', color: '#DC2626', bg: '#FEE2E2', link: '/profile', linkText: 'Xem chi tiết' },
}

// Thông báo giải đấu (referenceType TOURNAMENT, referenceId = id giải, matchId khi nói về đúng một trận).
// Gửi Ban tổ chức: mở đúng tab của giải trong màn quản lý giải (?panel=), kèm ?matchId= để làm nổi trận.
const ORGANIZER_PANELS = [
  [/^đề xuất gọi trận$/i, 'dispatch'],
  [/^(sự cố giải đấu|hai bên không khớp tỉ số|trận đấu chờ ban tổ chức chốt tỉ số)$/i, 'incidents'],
  [/^cơ sở phụ (đã đồng ý|từ chối|không trả lời kịp)$/i, 'schedule'],
]
const organizerQuery = (n) => {
  const title = (n.title || '').trim()
  const panel = ORGANIZER_PANELS.find(([pattern]) => pattern.test(title))?.[1]
  if (!panel || !n.referenceId) return ''
  return `tournamentId=${encodeURIComponent(n.referenceId)}&panel=${panel}${n.matchId && panel !== 'schedule' ? `&matchId=${encodeURIComponent(n.matchId)}` : ''}`
}

const playerTournamentLink = (n) => {
  const title = (n.title || '').trim()
  // Trận sắp bắt đầu / đã điểm danh / được gọi ra sân: mở vé giải (mã QR từng trận)
  if (n.referenceId && /trận đấu sắp bắt đầu|đã điểm danh giải đấu|mời ra sân thi đấu/i.test(title)) {
    return `/qr-pass?type=tournament&tournamentId=${encodeURIComponent(n.referenceId)}`
  }
  // Người chơi làm Ban tổ chức: tab tương ứng trong "Giải tôi tổ chức"
  const organizer = organizerQuery(n)
  if (organizer) return `/tournament?tab=organize&${organizer}`
  if (/^trận bạn bắt chính sắp bắt đầu$/i.test(title)) return '/tournament?tab=referee'
  // Thẻ đỏ bị trừ Fair Play: lịch sử Fair Play nằm ở hồ sơ
  if (/^bạn bị trừ điểm fair play$/i.test(title)) return '/profile'
  // Thông báo về một trận (tạm hoãn, xác nhận tỉ số, chờ BTC chốt, có lịch, đổi lịch, kết quả...): mở thẳng trận trong "Lịch thi đấu".
  // Thông báo cũ không có matchId thì mở chi tiết giải như trước.
  if (n.matchId) return `/tournament?tab=matches&matchId=${encodeURIComponent(n.matchId)}`
  return n.referenceId ? `/tournament?tournamentId=${encodeURIComponent(n.referenceId)}` : '/tournament'
}

// Chuông của chủ sân: các thông báo giải đấu mở ở trang /owner/tournament
const ownerTournamentLink = (n) => {
  if (/^có giải đấu muốn thuê sân của bạn$/i.test((n.title || '').trim())) return '/owner/tournament?facilityRequests=1'
  const organizer = organizerQuery(n)
  if (organizer) return `/owner/tournament?${organizer}`
  return n.referenceId ? `/owner/tournament?tournamentId=${encodeURIComponent(n.referenceId)}` : '/owner/tournament'
}

// Mở đúng màn hình theo referenceType + referenceId của thông báo
const linkFor = (n, style) => {
  // Thông báo đền bù voucher khi chủ sân hủy ca: BE chưa có type riêng nên nhận theo nội dung.
  if (/mã giảm/i.test(`${n.title} ${n.message}`)) return '/wallet/vouchers'
  // Được mời góp tiền đặt sân: mở khối "Đơn chia tiền đang chờ góp" ở trang chủ (chưa góp thì chưa có vé QR)
  if (n.referenceType === 'BOOKING' && n.referenceId && /góp tiền/i.test(`${n.title} ${n.message}`)) return `/dashboard?splitBooking=${n.referenceId}`
  if (n.referenceType === 'BOOKING' && n.referenceId) return `/qr-pass?type=booking&bookingId=${n.referenceId}`
  if (n.referenceType === 'LFG' && n.referenceId) return `/community?tab=joined`
  // "Đã check-in" của người chơi kèo (referenceType LFG_CARD, referenceId = id kèo): mở vé kèo (QR đã bị làm mờ)
  if (n.referenceType === 'LFG_CARD' && n.referenceId) return `/qr-pass?type=lfg&cardId=${encodeURIComponent(n.referenceId)}`
  // Được Admin tặng voucher (referenceType VOUCHER): mở ví voucher
  if (n.referenceType === 'VOUCHER') return '/wallet/vouchers'
  // Lời mời vào đội (referenceId = id lời mời): mở tab Đội của tôi, làm nổi lời mời đó
  if (n.referenceType === 'TEAM_INVITATION' && n.referenceId) return `/tournament?tab=teams&invitation=${encodeURIComponent(n.referenceId)}`
  // Thông báo đội (bị xóa khỏi đội, đội trưởng mới, lời mời được chấp nhận...): mở chi tiết đội
  if (n.referenceType === 'TEAM' && n.referenceId) return `/tournament?tab=teams&teamId=${encodeURIComponent(n.referenceId)}`
  // Chủ sân phản hồi / sửa phản hồi đánh giá cơ sở: đánh giá của tôi nằm ở trang hồ sơ
  if (n.referenceType === 'FACILITY_REVIEW') return '/profile'
  if (n.referenceType === 'TOURNAMENT') return playerTournamentLink(n)
  return style.link
}
const DEFAULT_STYLE = { icon: 'notifications', color: '#475569', bg: '#F1F5F9', link: '', linkText: 'Xem chi tiết' }

const timeAgo = (value) => {
  if (!value) return ''
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000)
  if (!Number.isFinite(minutes) || minutes < 1) return 'Vừa xong'
  if (minutes < 60) return `${minutes} phút trước`
  if (minutes < 1440) return `${Math.round(minutes / 60)} giờ trước`
  return new Date(value).toLocaleDateString('vi-VN')
}

// Thông báo từ API -> dạng hiển thị trong chuông
const toBellItem = (n) => {
  const style = TYPE_STYLES[n.type] || DEFAULT_STYLE
  return { ...style, ...n, details: '', time: timeAgo(n.createdAt), link: linkFor(n, style) }
}

const formatCleanTitle = (rawTitle = '') =>
  String(rawTitle || 'Thông báo')
    .replace(/\s*\((?:Trạng thái:\s*)?(?:PAID|PENDING|CANCELLED)\)\s*/gi, '')
    .replace(/\s*•\s*(?:Hoàn 100%|Không hoàn (?:tiền|Điểm))/gi, '')
    .replace(/!+$/, '')
    .trim()

const cleanNotificationText = (rawText = '') =>
  String(rawText || '')
    .replace(/Tiền giữ trong frozenBalance\s*•\s*/gi, '')
    .replace(/Tiền giữ trong frozenBalance/gi, 'Bảo chứng Ví Escrow')
    .trim()

const getShortSummary = (rawMessage = '') => {
  const cleaned = cleanNotificationText(rawMessage)
  if (!cleaned) return ''
  const firstSentence = cleaned.split(/\.\s+/)[0] || cleaned
  return firstSentence
    .replace(/,\s*bắt đầu\s+.*$/i, '')
    .replace(/\s*\(\d{1,2}:\d{2}\s+\d{1,2}\/\d{1,2}\/\d{4}\)\s*$/i, '')
    .replace(/\.$/, '')
    .trim()

}

// Nhóm theo type của BE: BOOKING | LFG | TEAM | TOURNAMENT | REVIEW | COMMUNITY | WALLET | REPORT | SYSTEM
const FILTER_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'booking', label: 'Đặt sân' },
  { key: 'wallet', label: 'Ví' },
  { key: 'lfg', label: 'Kèo LFG' },
  { key: 'tournament', label: 'Giải đấu' },
  { key: 'review', label: 'Đánh giá' },
]

// linkable = false: chỉ đánh dấu đã đọc, không chuyển trang (dùng cho Chủ sân vì link trong thông báo là trang Player)
// ownerBookingLinks: Chủ sân bấm thông báo đơn (referenceType BOOKING, vd "Ca sân đã tự check-out") thì mở chi tiết đơn ở trang Chủ sân,
// thông báo giải đấu (TOURNAMENT) thì mở trang Giải đấu của chủ sân
export default function NotificationBell({ linkable = true, ownerBookingLinks = false }) {
  const targetOf = (item) => {
    if (ownerBookingLinks && item.referenceType === 'BOOKING' && item.referenceId) return `/owner/bookings?bookingId=${encodeURIComponent(item.referenceId)}`
    if (ownerBookingLinks && item.referenceType === 'TOURNAMENT') return ownerTournamentLink(item)
    return linkable ? item.link : ''
  }
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('all')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [loading, setLoading] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [toastMessage, setToastMessage] = useState(null)
  const [expandedId, setExpandedId] = useState(null)
  const containerRef = useRef(null)

  // Thông báo lấy từ GET /api/v1/notifications, tải lại mỗi 60 giây, khi số chưa đọc đổi (kiểm tra 15 giây/lần)
  // và mỗi lần mở chuông
  const [notifications, setNotifications] = useState([])
  const knownIdsRef = useRef(null) // id đã tải (null: chưa tải lần nào) để nhận ra thông báo mới
  const [loadError, setLoadError] = useState('')

  // State Cài đặt thông báo & Push token
  const [showSettingsModal, setShowSettingsModal] = useState(false)
  const [settingsLoading, setSettingsLoading] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)
  const [settingTypes, setSettingTypes] = useState([])
  const [settingsError, setSettingsError] = useState('')
  const [pushEnabled, setPushEnabled] = useState(() => {
    return localStorage.getItem('sportnexus_browser_push_enabled') === 'true'
  })
  const [pushToken, setPushToken] = useState(() => {
    return localStorage.getItem('sportnexus_browser_push_token') || ''
  })

  const triggerToast = (msg) => setToastMessage(msg)
  // Toast tự tắt sau 3,5 giây (toast mới thì đếm lại từ đầu), có nút đóng
  useEffect(() => {
    if (!toastMessage) return undefined
    const timer = setTimeout(() => setToastMessage(null), 3500)
    return () => clearTimeout(timer)
  }, [toastMessage])

  // Số lượng chưa đọc từ server: GET /api/v1/notifications/unread-count (dự phòng: đếm trong danh sách đã tải)
  const fetchUnreadCount = useCallback(async (fallback) => {
    try {
      setUnreadCount(await getUnreadCount())
    } catch (err) {
      console.warn('[NotificationBell] unreadCount error:', err)
      if (typeof fallback === 'number') setUnreadCount(fallback)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const load = () => {
      setLoading(true)
      return getNotifications({ pageSize: 30 })
        .then(({ items }) => {
          if (cancelled) return
          const mapped = items.map(toBellItem)
          // Giữ lại các thông báo tạm phát sinh trong phiên (sự kiện player_new_notification)
          setNotifications((prev) => [...prev.filter((n) => n.local), ...mapped])
          setLoadError('')
          fetchUnreadCount(mapped.filter((n) => !n.read).length)
          // Mascot thông báo nổi dùng lại kết quả này để phát hiện thông báo mới
          window.dispatchEvent(new CustomEvent(NOTIFICATIONS_SYNCED_EVENT, { detail: mapped }))
          // Có thông báo mới (đặt sân, hủy, thanh toán…) → các màn đang mở tự tải lại (useLiveRefresh)
          const known = knownIdsRef.current
          if (known && mapped.some((n) => !known.has(n.id))) window.dispatchEvent(new CustomEvent(LIVE_REFRESH_EVENT))
          knownIdsRef.current = new Set([...(known || []), ...mapped.map((n) => n.id)])
        })
        .catch((error) => !cancelled && setLoadError(error?.message || 'Không tải được thông báo.'))
        .finally(() => !cancelled && setLoading(false))
    }
    load()
    const timer = setInterval(load, 60000)
    // Chưa có realtime: kiểm tra số chưa đọc (API nhẹ) mỗi 15 giây, đổi thì tải lại danh sách. Tab ẩn thì bỏ qua.
    let lastCount = null
    const check = () => {
      if (document.visibilityState !== 'visible') return
      getUnreadCount()
        .then((count) => {
          if (cancelled) return
          if (lastCount !== null && count !== lastCount) load()
          lastCount = count
          setUnreadCount(count)
        })
        .catch(() => { /* lỗi mạng tạm thời: lần kiểm tra sau thử lại */ })
    }
    check()
    const checkTimer = setInterval(check, 15000)
    document.addEventListener('visibilitychange', check)
    // Realtime: BE đẩy "notificationReceived" ngay khi có thông báo mới (vd chủ sân vừa quét check-in)
    // → tải lại ngay, các màn đang mở (vé QR…) tự cập nhật. Kiểm tra 15 giây ở trên là dự phòng khi mất kết nối.
    const offHub = onHubEvent('notificationReceived', load, { onReconnected: load })
    return () => {
      offHub()
      cancelled = true
      clearInterval(timer)
      clearInterval(checkTimer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [isOpen, fetchUnreadCount])

  // Bấm bong bóng của mascot → mở danh sách thông báo
  useEffect(() => {
    const open = () => setIsOpen(true)
    window.addEventListener(OPEN_NOTIFICATIONS_EVENT, open)
    return () => window.removeEventListener(OPEN_NOTIFICATIONS_EVENT, open)
  }, [])

  // Đóng khi click ngoài dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  // Lắng nghe sự kiện thông báo thời gian thực từ app
  useEffect(() => {
    const handleNewNotification = (e) => {
      if (!e.detail) return
      const rawType = e.detail.type || 'booking'
      const icon =
        e.detail.icon ||
        (rawType === 'checkin'
          ? 'qr_code_scanner'
          : rawType === 'feedback' || rawType === 'rating'
          ? 'star'
          : rawType === 'transaction'
          ? 'receipt_long'
          : rawType === 'wallet'
          ? 'account_balance_wallet'
          : rawType === 'friend_code'
          ? 'share'
          : 'sports_tennis')

      const color =
        e.detail.color ||
        (rawType === 'checkin'
          ? '#16A34A'
          : rawType === 'feedback' || rawType === 'rating'
          ? '#EA580C'
          : rawType === 'transaction'
          ? '#0284C7'
          : rawType === 'wallet'
          ? '#15803D'
          : rawType === 'friend_code'
          ? '#DB2777'
          : '#15803D')

      const bg =
        e.detail.bg ||
        (rawType === 'checkin'
          ? '#DCFCE7'
          : rawType === 'feedback' || rawType === 'rating'
          ? '#FFEDD5'
          : rawType === 'transaction'
          ? '#E0F2FE'
          : rawType === 'wallet'
          ? '#EAF7EE'
          : rawType === 'friend_code'
          ? '#FCE7F3'
          : '#EAF7EE')

      const item = {
        local: true,
        id: `notif-${Date.now()}`,
        time: 'Vừa xong',
        read: false,
        icon,
        color,
        bg,
        message: e.detail.message || e.detail.content || '',
        details: e.detail.details || '',
        link: e.detail.link || '/checkin',
        linkText: e.detail.linkText || (rawType === 'booking' ? 'Xem vé QR Pass' : rawType === 'transaction' || rawType === 'wallet' ? 'Xem ví Escrow' : 'Xem chi tiết'),
        ...e.detail,
      }

      setNotifications((prev) => [item, ...prev])
      setUnreadCount((prev) => prev + 1)
      if (e.detail.title) triggerToast(`${e.detail.title}`)
    }

    window.addEventListener('player_new_notification', handleNewNotification)
    return () => {
      window.removeEventListener('player_new_notification', handleNewNotification)
    }
  }, [])

  // Đánh dấu tất cả đã đọc: PUT /api/v1/notifications/read-all
  const handleMarkAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    setUnreadCount(0)
    markAllNotificationsRead()
      .then(() => triggerToast('Đã đánh dấu tất cả thông báo là đã đọc'))
      .catch((err) => {
        console.warn('[NotificationBell] markAllAsRead error:', err)
        fetchUnreadCount()
      })
  }

  // Xóa 1 thông báo theo ID: DELETE /api/v1/notifications/{id}
  const handleDeleteSingleNotification = async (e, id) => {
    e.stopPropagation()
    try {
      await deleteNotification(id)
    } catch (err) {
      toast.error(err?.message || 'Không xóa được thông báo.')
    }
    setNotifications((prev) => prev.filter((n) => n.id !== id))
    fetchUnreadCount()
    triggerToast('Đã xóa thông báo')
  }

  // Xóa các thông báo đã đọc (BE chỉ xóa thông báo đã đọc): DELETE /api/v1/notifications
  const handleClearAll = async () => {
    if (!(await confirmDialog('Xóa tất cả thông báo đã đọc?'))) return
    setNotifications((prev) => prev.filter((n) => !n.read))
    deleteReadNotifications()
      .then(() => triggerToast('Đã xóa các thông báo đã đọc'))
      .catch((err) => console.warn('[NotificationBell] deleteReadNotifications error:', err))
  }

  // Đánh dấu 1 thông báo là đã đọc: PUT /api/v1/notifications/{id}/read
  const handleItemClick = (item) => {
    setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)))
    if (!item.read && !item.local) {
      setUnreadCount((c) => Math.max(0, c - 1))
      markNotificationRead(item.id).catch(() => {})
    }
    setExpandedId((prev) => (prev === item.id ? null : item.id))
  }

  const handleNavigateLink = (e, item) => {
    e.stopPropagation()
    const target = targetOf(item)
    if (target) {
      setIsOpen(false)
      navigate(target)
    }
  }

  // 5. Mở modal Cài đặt thông báo: GET /api/v1/notifications/settings
  const handleOpenSettingsModal = async () => {
    setShowSettingsModal(true)
    setSettingsLoading(true)
    setSettingsError('')
    try {
      setSettingTypes(await getNotificationSettings())
    } catch (err) {
      setSettingTypes([])
      setSettingsError(err?.message || 'Không tải được cài đặt thông báo.')
    } finally {
      setSettingsLoading(false)
    }
  }

  // 6. Lưu Cài đặt thông báo: PUT /api/v1/notifications/settings
  const handleSaveSettings = async () => {
    setSavingSettings(true)
    try {
      await updateNotificationSettings(settingTypes)
      triggerToast('Đã cập nhật cài đặt thông báo thành công.')
      setShowSettingsModal(false)
    } catch (err) {
      triggerToast(`${err?.message || 'Không thể lưu cài đặt'}`)
    } finally {
      setSavingSettings(false)
    }
  }

  // 7. Bật / Tắt nhận Push Notification thiết bị: POST / DELETE /api/v1/notifications/devices
  const handleTogglePushNotifications = async () => {
    if (!pushEnabled) {
      // Yêu cầu quyền Browser Notification
      if (typeof window !== 'undefined' && 'Notification' in window) {
        const permission = await Notification.requestPermission()
        if (permission !== 'granted') {
          triggerToast('Bạn đã từ chối quyền gửi thông báo trên trình duyệt')
          return
        }
      }

      // Thông báo đẩy cần token thật từ Firebase Cloud Messaging (FE chưa tích hợp FCM).
      // Không gửi token tự tạo lên BE vì BE sẽ đẩy FCM tới token không tồn tại.
      const generatedToken = pushToken
      if (!generatedToken) {
        triggerToast('ℹ️ Thông báo đẩy ngoài trình duyệt chưa được bật. Bạn vẫn nhận thông báo trong chuông khi đang mở SportNexus.')
        return
      }
      try {
        await registerDeviceToken({ token: generatedToken, platform: 'web' })
        setPushToken(generatedToken)
        setPushEnabled(true)
        localStorage.setItem('sportnexus_browser_push_token', generatedToken)
        localStorage.setItem('sportnexus_browser_push_enabled', 'true')
        triggerToast('Đã kích hoạt nhận thông báo đẩy trên trình duyệt thành công.')
      } catch (err) {
        triggerToast(`${err?.message || 'Lỗi đăng ký token thiết bị'}`)
      }
    } else {
      // Hủy đăng ký push notification
      try {
        if (pushToken) {
          await unregisterDeviceToken({ token: pushToken })
        }
        setPushEnabled(false)
        localStorage.setItem('sportnexus_browser_push_enabled', 'false')
        triggerToast('Đã tắt nhận thông báo đẩy trên trình duyệt')
      } catch (err) {
        triggerToast(`${err?.message || 'Lỗi hủy token thiết bị'}`)
      }
    }
  }

  // Lọc theo tab & chỉ hiện thông báo chưa đọc
  const filteredNotifications = notifications.filter(
    (n) => (!unreadOnly || !n.read) && (activeTab === 'all' || n.type === activeTab)
  )

  return (
    <div className="relative" ref={containerRef}>
      {/* Toast thông báo nhanh */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            background: '#1F2937',
            color: '#FFFFFF',
            padding: '10px 18px',
            borderRadius: '12px',
            fontSize: '13px',
            fontWeight: 600,
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            animation: 'fadeIn 0.2s ease-in-out',
          }}
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Đóng thông báo"
            style={{ marginLeft: '4px', background: 'transparent', border: 'none', color: '#FFFFFF', cursor: 'pointer', padding: 0, display: 'flex', fontSize: '16px', lineHeight: 1 }}
          >
            ×
          </button>
        </div>
      )}

      {/* Nút Chuông Thông Báo */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`relative flex items-center justify-center w-[42px] h-[42px] rounded-full transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-200 cursor-pointer ${
          isOpen
            ? 'bg-[#15803D] text-white shadow-lg shadow-[#15803D]/30 ring-2 ring-[#86EFAC] scale-105'
            : 'bg-gradient-to-br from-[#EAF7EE] via-[#E2F7E7] to-[#DCFCE7] text-[#15803D] border-2 border-[#86EFAC] shadow-[0_3px_10px_rgba(21,128,61,0.20)] hover:shadow-[0_4px_16px_rgba(21,128,61,0.32)] hover:border-[#22C55E] hover:-translate-y-px active:scale-95'
        }`}
        title="Chuông thông báo người chơi"
        aria-label="Thông báo"
      >
        <span
          className="material-symbols-outlined text-[23px]"
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          {unreadCount > 0 ? 'notifications_active' : 'notifications'}
        </span>

        {/* Unread Badge Nổi Bật với hiệu ứng Ping */}
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-[22px] min-w-[22px] items-center justify-center">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-60" />
            <span className="relative inline-flex min-w-[22px] h-[22px] px-1 items-center justify-center rounded-full bg-gradient-to-r from-red-500 to-rose-600 text-white font-black text-[13px] border-2 border-white shadow-md">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          </span>
        )}
      </button>

      {/* Dropdown Menu Popup */}
      {isOpen && (
        <div className="absolute right-0 sm:-right-8 mt-2.5 w-[360px] sm:w-[470px] bg-white rounded-[20px] shadow-2xl border border-gray-200/90 z-50 overflow-hidden animate-fadeIn flex flex-col max-h-[85vh]">
          {/* Header Dropdown */}
          <div className="p-4 pb-3 bg-gradient-to-r from-[#F7FCF8] to-[#EEF9F0] border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#15803D] text-[24px]">
                notifications
              </span>
              <h3 className="font-extrabold text-[16px] text-[#111827]">Thông Báo</h3>
              {unreadCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 font-extrabold text-[13px]">
                  {unreadCount} mới
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 text-[13px]">
              {/* Nút Cài đặt thông báo */}
              <button
                type="button"
                onClick={handleOpenSettingsModal}
                className="p-1.5 rounded-lg text-gray-500 hover:text-[#15803D] hover:bg-[#DCFCE7] font-semibold transition-colors cursor-pointer"
                title="Cài đặt loại thông báo & Push token"
              >
                <span className="material-symbols-outlined text-[17px]">settings</span>
              </button>

              {/* Nút Đánh dấu tất cả đã đọc */}
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllAsRead}
                  className="px-2.5 py-1 rounded-lg text-[#15803D] hover:bg-[#DCFCE7] font-bold transition-colors flex items-center gap-1 cursor-pointer"
                  title="Đánh dấu tất cả là đã đọc"
                >
                  <span className="material-symbols-outlined text-[14px]">done_all</span>
                  <span>Đã đọc</span>
                </button>
              )}

              {/* Nút Xóa tất cả */}
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 font-semibold transition-colors cursor-pointer"
                  title="Xoá tất cả thông báo"
                >
                  <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
                </button>
              )}
            </div>
          </div>

          {/* Bộ Lọc Tabs & Checkbox Chỉ chưa đọc */}
          <div className="flex items-center justify-between px-3 py-2 bg-[#FAFBF9] border-b border-gray-100 text-[13px] gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3 py-1.5 rounded-full font-bold text-[13px] whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-150 cursor-pointer ${
                    activeTab === tab.key
                      ? 'bg-[#15803D] text-white shadow-xs'
                      : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200/90'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-1.5 text-[13px] font-semibold text-gray-600 cursor-pointer shrink-0 select-none pl-1">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(e) => setUnreadOnly(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#15803D] rounded-lg cursor-pointer"
              />
              <span>Chưa đọc</span>
            </label>
          </div>

          {/* Danh sách thông báo */}
          <div className="flex-1 overflow-y-auto divide-y divide-gray-100 max-h-[440px]">
            {loading ? (
              <div className="py-12 text-center text-gray-400">
                <span className="material-symbols-outlined text-[28px] animate-spin">sync</span>
                <p className="text-[13px] mt-1 font-medium">Đang cập nhật thông báo...</p>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="py-12 px-4 text-center">
                <div className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto mb-2.5">
                  <span className="material-symbols-outlined text-[24px]">notifications_off</span>
                </div>
                <p className="font-bold text-gray-700 text-[13px]">
                  {unreadOnly ? 'Không có thông báo chưa đọc nào' : 'Chưa có thông báo trong mục này'}
                </p>
                <p className="text-gray-400 text-[13px] mt-0.5">
                  Các cập nhật {FILTER_TABS.find((t) => t.key === activeTab)?.label} sẽ hiển thị tại đây
                </p>
              </div>
            ) : (
              filteredNotifications.map((item) => (
                <div
                  role="button" tabIndex={0} onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.currentTarget.click() } }}
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer group relative ${
                    item.read
                      ? 'bg-white hover:bg-gray-50/80'
                      : 'bg-[#F0FAF2]/60 hover:bg-[#EAF7EE]'
                  }`}
                >
                  {/* Icon Loại Thông Báo */}
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-2xs"
                    style={{ backgroundColor: item.bg, color: item.color }}
                  >
                    <span className="material-symbols-outlined text-[19px]">
                      {item.icon}
                    </span>
                  </div>

                  {/* Nội Dung */}
                  <div className="flex-1 min-w-0 pr-6">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <h4
                        className={`text-[13px] leading-snug truncate ${
                          item.read
                            ? 'font-bold text-gray-800'
                            : 'font-extrabold text-[#111827]'
                        }`}
                      >
                        {formatCleanTitle(item.title)}
                      </h4>
                      {!item.read && (
                        <span className="w-2 h-2 rounded-full bg-[#15803D] shrink-0" />
                      )}
                    </div>

                    <p className={`text-[13px] text-gray-600 leading-snug ${expandedId === item.id ? 'whitespace-normal break-words' : 'truncate'}`}>
                      {expandedId === item.id ? cleanNotificationText(item.message) : getShortSummary(item.message)}
                    </p>

                    {expandedId === item.id && item.details && (
                      <div className="mt-1.5 p-2 px-2.5 rounded-lg bg-gray-50 border border-gray-100 text-[13px] text-gray-700 font-medium break-words" style={{ overflowWrap: 'anywhere' }}>
                        {cleanNotificationText(item.details)}
                      </div>
                    )}

                    <div className="flex items-center justify-between mt-2 text-[13px]">
                      <span className="text-gray-400 flex items-center gap-1 font-medium">
                        <span className="material-symbols-outlined text-[13px]">schedule</span>
                        {item.time}
                      </span>
                      {expandedId === item.id && item.linkText && (!ownerBookingLinks || targetOf(item)) && (
                        <button type="button" onClick={(e) => handleNavigateLink(e, item)} className="bg-transparent border-0 p-0 cursor-pointer text-[#15803D] font-bold hover:underline flex items-center gap-0.5">
                          {ownerBookingLinks ? 'Mở chi tiết đơn' : item.linkText}
                          <span className="material-symbols-outlined text-[13px]">chevron_right</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Nút Xóa 1 thông báo */}
                  <button
                    type="button"
                    onClick={(e) => handleDeleteSingleNotification(e, item.id)}
                    className="absolute top-3 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Xóa thông báo này"
                  >
                    <span className="material-symbols-outlined text-[15px]">close</span>
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Footer Dropdown */}
          <div className="p-3 bg-[#FAFBF9] border-t border-gray-100 flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-1.5 text-gray-500 font-medium">
              <span className={`w-2 h-2 rounded-full ${pushEnabled ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
              <span>{pushEnabled ? 'Push Notification: Đang bật' : 'Push Notification: Đã tắt'}</span>
            </div>
            <span className={loadError ? 'text-red-600 font-medium' : 'text-gray-500 font-medium'}>
              {loadError || 'Tự động cập nhật mỗi phút'}
            </span>
          </div>
        </div>
      )}

      {/* MODAL CÀI ĐẶT THÔNG BÁO & THIẾT BỊ (GET /api/v1/notifications/settings, PUT /settings, POST /devices, DELETE /devices) */}
      {showSettingsModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '20px',
              maxWidth: '520px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
              border: '1px solid rgba(45, 95, 63, 0.15)',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '1px solid #E5E7EB', paddingBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '12px', background: '#DCFCE7', color: '#15803D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '22px' }}>settings</span>
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#1C3524' }}>
                    Cài đặt thông báo
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#6B7280' }}>
                    Chọn các sự kiện bạn muốn nhận thông báo và quản lý thông báo đẩy trình duyệt
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280' }}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {settingsLoading ? (
              <div style={{ textAlign: 'center', padding: '30px', color: '#6B7280' }}>
                <span className="material-symbols-outlined" style={{ animation: 'spin 1s linear infinite', fontSize: '28px' }}>
                  sync
                </span>
                <p style={{ marginTop: '8px', fontSize: '13px' }}>Đang tải cài đặt thông báo...</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* 1. Push Notification trên Trình duyệt */}
                <div style={{ padding: '14px', background: '#F0FDF4', borderRadius: '12px', border: '1px solid #DCFCE7' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <div style={{ fontWeight: 800, fontSize: '13px', color: '#15803D', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                        notifications_active
                      </span>
                      Thông báo đẩy Web Push (Trình duyệt)
                    </div>
                    <button
                      type="button"
                      onClick={handleTogglePushNotifications}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '20px',
                        border: 'none',
                        background: pushEnabled ? '#15803D' : '#D1D5DB',
                        color: '#FFFFFF',
                        fontWeight: 700,
                        fontSize: '13px',
                        cursor: 'pointer',
                        transition: 'background-color 0.2s, border-color 0.2s, color 0.2s, box-shadow 0.2s, transform 0.2s, opacity 0.2s',
                      }}
                    >
                      {pushEnabled ? 'Đang Bật' : 'Đang Tắt'}
                    </button>
                  </div>
                  <p style={{ margin: 0, fontSize: '13px', color: '#4B5563', lineHeight: 1.4 }}>
                    Nhận thông báo tức thì về lịch đấu, bạn chơi xác nhận vào sân và thanh toán ví Escrow ngay cả khi bạn không mở tab SportNexus.
                  </p>
                  {pushToken && (
                    <div style={{ marginTop: '6px', fontSize: '13px', color: '#6B7280', fontFamily: 'monospace' }}>
                      Token: {pushToken.slice(0, 24)}...
                    </div>
                  )}
                </div>

                {/* 2. Danh mục sự kiện thông báo */}
                <div>
                  <h4 style={{ margin: '0 0 10px', fontSize: '13px', fontWeight: 800, color: '#1F2937' }}>
                    Chọn loại thông báo bạn muốn nhận:
                  </h4>
                  {settingsError && (
                    <p role="alert" style={{ margin: 0, fontSize: '13px', color: '#B91C1C' }}>{settingsError}</p>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {settingTypes.map((cat) => {
                      const isDisabled = !cat.enabled
                      return (
                        <label
                          key={cat.type}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '10px',
                            padding: '10px 12px',
                            borderRadius: '12px',
                            border: '1px solid #E5E7EB',
                            background: isDisabled ? '#F9FAFB' : '#FFFFFF',
                            cursor: cat.mandatory ? 'not-allowed' : 'pointer',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={!isDisabled}
                            disabled={cat.mandatory}
                            onChange={(e) => {
                              const enabled = e.target.checked
                              setSettingTypes((list) => list.map((t) => (t.type === cat.type ? { ...t, enabled } : t)))
                            }}
                            style={{ marginTop: '2px', width: '16px', height: '16px', accentColor: '#15803D', cursor: cat.mandatory ? 'not-allowed' : 'pointer' }}
                          />
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: isDisabled ? '#9CA3AF' : '#1F2937' }}>
                              {cat.label}
                            </div>
                            {cat.mandatory && (
                              <div style={{ fontSize: '13px', color: '#6B7280' }}>
                                Bắt buộc, không tắt được
                              </div>
                            )}
                          </div>
                        </label>
                      )
                    })}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                  <button
                    type="button"
                    onClick={() => setShowSettingsModal(false)}
                    style={{
                      padding: '9px 16px',
                      borderRadius: '12px',
                      border: '1px solid #D1D5DB',
                      background: '#FFFFFF',
                      color: '#4B5563',
                      fontWeight: 600,
                      fontSize: '13px',
                      cursor: 'pointer',
                    }}
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    disabled={savingSettings || settingTypes.length === 0}
                    onClick={handleSaveSettings}
                    style={{
                      padding: '9px 20px',
                      borderRadius: '12px',
                      border: 'none',
                      background: savingSettings || settingTypes.length === 0 ? '#9CA3AF' : '#15803D',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '13px',
                      cursor: savingSettings || settingTypes.length === 0 ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    {savingSettings ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
