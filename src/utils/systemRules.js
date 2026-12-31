// Quy tắc hệ thống Admin chỉnh được (GET /api/v1/master-data/rules), dùng chung cho mọi màn.
// RULE_DEFAULTS là mặc định của BE, chỉ dùng khi chưa tải xong hoặc gọi API lỗi (mất mạng):
// đây là giá trị thật của hệ thống khi Admin chưa đổi, không phải dữ liệu giả.
// Đơn vị theo đúng tên key (Minutes / Hours / Days / Percent, tiền là Điểm, điểm Fair Play là số dương).
// Không import tĩnh rulesApi / apiClient: các file luật (lfgPolicy, recurringBooking, tournamentRules…) được test nạp
// thẳng trong Node, nơi apiClient không chạy được (import.meta.env). API chỉ nạp khi thật sự tải quy tắc.
import { LIVE_REFRESH_EVENT } from '../hooks/useLiveRefresh.js'

export const RULE_DEFAULTS = Object.freeze({
  // Đặt sân
  BookingMaxSlotsPerOrder: 24,
  BookingRecurringMinSessions: 4,
  BookingSplitPaymentMinutes: 30,
  CheckInOpenBeforeMinutes: 30,
  // Người chơi hủy đặt sân (cũng dùng cho hoàn tiền kèo ghép)
  BookingCancelFullRefundDays: 7,
  BookingCancelPartialRefundDays: 3,
  BookingCancelPartialRefundPercent: 80,
  BookingCancelLateRefundHours: 48,
  BookingCancelLateRefundPercent: 50,
  // Chủ sân / cơ sở
  RecurringDiscountMaxPercent: 50,
  OwnerLateCancelHours: 48,
  OwnerLateCancelFinePercent: 20,
  OwnerCancelFinePercent: 10,
  OwnerCancelVoucherPercent: 10,
  FacilitySuspensionOwnerResponseHours: 48,
  // Ghép kèo
  LfgLockMinutes: 2880,
  LfgMaxCourtSlots: 6,
  LfgHostCancelVoucherPercent: 5,
  FairPlayMinClaimScore: 30,
  // Điểm Fair Play
  FairPlayLateMinutes: 15,
  FairPlayNoShowPenalty: 10,
  FairPlayRecoveryCap: 40,
  FairPlayLfgLateCancelPenalty: 10,
  FairPlayLfgHostCancelPenalty: 10,
  FairPlayOwnerLateCancelPenalty: 10,
  FairPlayOwnerUnjustifiedLateCancelPenalty: 20,
  FairPlayOwnerUnjustifiedCancelPenalty: 10,
  // Giải đấu
  TournamentMorningStartHour: 6,
  TournamentAfternoonStartHour: 12,
  TournamentEveningStartHour: 18,
  TournamentEveningEndHour: 22,
  TournamentMaxDays: 30,
  TournamentRegistrationLeadMinutes: 2880,
  TournamentMatchEscalationHours: 24,
  TournamentMinOrganizerFairPlay: 80,
  // Tài chính, cộng đồng
  WalletMinDeposit: 10000,
  WalletMaxDeposit: 50000000,
  CommentEditMinutes: 15,
  // Elo: mức sàn, điều kiện lên bảng xếp hạng, điều kiện mặc định của giải Bán chuyên / Chuyên nghiệp
  EloFloor: 0,
  EloLeaderboardMinMatches: 1,
  EloSemiProMinRating: 1200,
  EloSemiProMinMatches: 3,
  EloProMinRating: 1500,
  EloProMinMatches: 10,
})

let current = RULE_DEFAULTS
const listeners = new Set()

// Giá trị đang áp dụng (đọc tại thời điểm gọi, dùng được ngoài component)
export const getRules = () => current

export function subscribeRules(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Gộp dữ liệu BE vào mặc định: chỉ nhận số hợp lệ, key BE không trả thì giữ mặc định
export function mergeRules(data) {
  const next = { ...RULE_DEFAULTS }
  for (const [key, value] of Object.entries(data || {})) {
    const num = Number(value)
    if (value !== null && value !== '' && Number.isFinite(num)) next[key] = num
  }
  return Object.freeze(next)
}

export async function loadRules() {
  try {
    const { getPublicRules } = await import('../api/rulesApi.js')
    const next = mergeRules(await getPublicRules())
    const changed = Object.keys(next).some((key) => next[key] !== current[key])
    if (!changed) return
    current = next
    listeners.forEach((listener) => listener())
  } catch (error) {
    console.warn('[systemRules] Không tải được quy tắc hệ thống, dùng giá trị đang có:', error)
  }
}

// Gọi một lần khi mở web: tải ngay, tải lại khi quay lại tab và khi có thông báo mới
// (Admin đổi quy tắc công khai thì mọi tài khoản nhận thông báo "Cập nhật chính sách hoạt động").
let started = false
export function startRulesSync({ minGapMs = 60000 } = {}) {
  if (started || typeof window === 'undefined') return
  started = true
  let last = Date.now()
  const reload = (force = false) => {
    if (!force && Date.now() - last < minGapMs) return
    last = Date.now()
    loadRules()
  }
  loadRules()
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && reload())
  window.addEventListener('focus', () => reload())
  window.addEventListener(LIVE_REFRESH_EVENT, () => reload(true))
}

// Câu chữ: số giờ / ngày gọn ("48 giờ", "7 ngày", "1,5 giờ"); từ 72 giờ chẵn ngày mới đổi ra ngày
export const formatHours = (hours) => {
  const h = Number(hours) || 0
  if (h >= 72 && h % 24 === 0) return `${h / 24} ngày`
  return `${h.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giờ`
}
export const formatMinutes = (minutes) => {
  const m = Number(minutes) || 0
  return m >= 60 && m % 60 === 0 ? formatHours(m / 60) : `${m} phút`
}
