// Vé QR của tôi (GET /checkin/my-tickets): chia tab theo status BE trả về và dựng tham số URL để mở vé.

// status → nhãn, tab, cách hiện QR (clear: rõ, blur: làm mờ, none: không vẽ)
export const TICKET_STATUS = {
  ACTIVE: { label: 'Dùng được', tab: 'upcoming', qr: 'clear' },
  PENDING_PAYMENT: { label: 'Chờ góp đủ tiền', tab: 'upcoming', qr: 'none' },
  CHECKED_IN: { label: 'Đã check-in', tab: 'used', qr: 'blur' },
  EXPIRED: { label: 'Hết hạn', tab: 'expired', qr: 'blur' },
  CANCELLED: { label: 'Đã hủy', tab: 'expired', qr: 'none' },
}

export const TICKET_TABS = [
  ['upcoming', 'Sắp tới'],
  ['used', 'Đã dùng'],
  ['expired', 'Hết hạn / Đã hủy'],
]

export const TICKET_TYPE_LABEL = { BOOKING: 'Đặt sân', LFG: 'Kèo LFG', TOURNAMENT: 'Giải đấu' }

export const ticketStatusOf = (ticket) => TICKET_STATUS[String(ticket?.status || '').toUpperCase()] || TICKET_STATUS.EXPIRED

// Sắp tới: vé bắt đầu sớm nhất lên đầu. Đã dùng / hết hạn: vé gần đây nhất lên đầu.
// Vé chưa có giờ bắt đầu (vd giải chưa công bố lịch) xếp cuối, giữ nguyên thứ tự BE trả.
const startAt = (ticket) => {
  const at = new Date(ticket?.startTime).getTime()
  return ticket?.startTime && Number.isFinite(at) ? at : null
}
export const ticketsOfTab = (tickets, tab) => {
  const dir = tab === 'upcoming' ? 1 : -1
  return (tickets || [])
    .filter((ticket) => ticketStatusOf(ticket).tab === tab)
    .sort((a, b) => {
      const x = startAt(a)
      const y = startAt(b)
      if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1
      return (x - y) * dir
    })
}

// Loại vé BE → tham số trang vé (type + khóa id mà trang đang đọc)
const PARAMS = { BOOKING: ['booking', 'bookingId'], LFG: ['lfg', 'cardId'], TOURNAMENT: ['tournament', 'tournamentId'] }
// Khóa mã vé trên URL của trang vé (có một trong các khóa này = đang xem chi tiết 1 vé)
export const TICKET_ID_KEYS = ['bookingId', 'cardId', 'lfgId', 'tournamentId']

export function ticketSearchParams(ticket, current) {
  const [type, key] = PARAMS[String(ticket?.ticketType || '').toUpperCase()] || []
  if (!type) return null
  const next = new URLSearchParams(current)
  TICKET_ID_KEYS.forEach((k) => next.delete(k))
  next.set('type', type)
  next.set(key, ticket.refId)
  return next
}

// Mã tĩnh không đổi nên lưu lại được: mất mạng vẫn mở được vé đã xem (lưu trong trình duyệt, theo tài khoản)
const CACHE_PREFIX = 'snx_ticket_cache:'
export function readTicketCache(key) {
  try { return JSON.parse(localStorage.getItem(CACHE_PREFIX + key) || 'null') } catch { return null }
}
export function writeTicketCache(key, value) {
  try { localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(value)) } catch { /* trình duyệt chặn lưu / đầy bộ nhớ */ }
}
// Lỗi do mất mạng (normalizeApiError trả status 0 khi không tới được máy chủ)
export const isOfflineError = (error) => (typeof navigator !== 'undefined' && navigator.onLine === false) || error?.status === 0

// Vé mặc định của 1 loại khi URL chưa có id: vé dùng được sớm nhất, không có thì vé gần nhất
export function defaultTicketOf(tickets, ticketType) {
  const ofType = (tickets || []).filter((ticket) => String(ticket.ticketType).toUpperCase() === ticketType)
  return ofType.find((ticket) => String(ticket.status).toUpperCase() === 'ACTIVE') || ofType[ofType.length - 1] || null
}
