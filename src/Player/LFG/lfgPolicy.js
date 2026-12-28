// Số liệu chính sách kèo ghép — CHỈ dùng để hiển thị câu chữ giải thích.
// Số tiền hoàn / điểm bị trừ thật luôn theo kết quả BE trả (message của POST /lfgs/{id}/leave,
// data của POST /lfgs/{id}/cancel: refundPercent, hostRefund, fairPlayPenalty…).
// Các mốc và mức do Admin cấu hình (GET /master-data/rules), đọc tại thời điểm dùng nên luôn theo giá trị mới nhất;
// component hiển thị nên gọi useRules() để vẽ lại khi giá trị đổi.
import { formatHours, getRules } from '../../utils/systemRules.js'

export const LFG_POLICY = {
  // Dưới mốc chốt kèo: không được hoàn (rời kèo còn bị trừ Fair Play)
  get lockHours() { return getRules().LfgLockMinutes / 60 },
  // Bậc hoàn theo thời gian còn lại tới giờ chơi (dùng chung bậc hủy đặt sân): áp dụng cho người rời kèo
  // và tiền sân của chủ kèo khi hủy kèo. Phần người rời kèo không được hoàn chuyển cho chủ kèo.
  get refundTiers() {
    const r = getRules()
    const fullH = r.BookingCancelFullRefundDays * 24
    const partialH = r.BookingCancelPartialRefundDays * 24
    const lateH = r.BookingCancelLateRefundHours
    return [
      { minHours: fullH, percent: 100, label: `Từ ${formatHours(fullH)}` },
      { minHours: partialH, percent: r.BookingCancelPartialRefundPercent, label: `Từ ${formatHours(partialH)}` },
      { minHours: lateH, percent: r.BookingCancelLateRefundPercent, label: `Từ ${formatHours(lateH)}` },
      { minHours: 0, percent: 0, label: `Dưới ${formatHours(lateH)}` },
    ]
  },
  // Rời kèo sau mốc chốt: trừ điểm Fair Play
  get lateLeaveFairPlay() { return getRules().FairPlayLfgLateCancelPenalty },
  // Chủ kèo hủy kèo: trừ điểm Fair Play; người tham gia được hoàn 100% và nhận mã giảm giá
  get hostCancelFairPlay() { return getRules().FairPlayLfgHostCancelPenalty },
  get hostCancelVoucherPercent() { return getRules().LfgHostCancelVoucherPercent },
  // Trễ check-in quá N phút coi như vắng mặt, trừ điểm Fair Play
  get checkInGraceMinutes() { return getRules().FairPlayLateMinutes },
  get noShowFairPlay() { return getRules().FairPlayNoShowPenalty },
  // Môn đồng đội: bắt buộc ghép kèo theo đội (Team vs Team). Tiền sân chia đôi cho 2 đội trưởng, không chia tiền trong đội.
  // Các môn khác (cầu lông, pickleball, tennis…) chọn đánh đơn 1 vs 1 hoặc đôi 2 vs 2.
  teamSportKeys: ['football', 'basketball', 'volleyball'],
}

// Bậc hoàn áp dụng khi còn `hoursLeft` giờ tới giờ chơi (không rõ giờ chơi thì null)
export function lfgRefundTier(hoursLeft) {
  if (!Number.isFinite(hoursLeft)) return null
  const tiers = LFG_POLICY.refundTiers
  return tiers.find((tier) => hoursLeft >= tier.minHours) || tiers[tiers.length - 1]
}

// "từ 7 ngày 100%, từ 3 ngày 80%, từ 48 giờ 50%, dưới 48 giờ 0%"
export const refundTiersText = () =>
  LFG_POLICY.refundTiers.map((tier) => `${tier.label.toLowerCase()} ${tier.percent}%`).join(', ')
