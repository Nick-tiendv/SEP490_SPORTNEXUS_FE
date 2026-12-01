// Số liệu chính sách kèo ghép (luật BE) — CHỈ dùng để hiển thị câu chữ giải thích.
// Số tiền hoàn / điểm bị trừ thật luôn theo kết quả BE trả (message của POST /lfgs/{id}/leave,
// data của POST /lfgs/{id}/cancel: refundPercent, hostRefund, fairPlayPenalty…). BE đổi luật thì sửa tại đây.
export const LFG_POLICY = {
  // Dưới mốc này: không được hoàn (rời kèo còn bị trừ Fair Play)
  lockHours: 48,
  // Bậc hoàn theo thời gian còn lại tới giờ chơi: áp dụng cho người rời kèo và tiền sân của chủ kèo khi hủy kèo.
  // Phần người rời kèo không được hoàn chuyển cho chủ kèo.
  refundTiers: [
    { minHours: 7 * 24, percent: 100, label: 'Từ 7 ngày' },
    { minHours: 3 * 24, percent: 80, label: 'Từ 3 ngày' },
    { minHours: 48, percent: 50, label: 'Từ 48 giờ' },
    { minHours: 0, percent: 0, label: 'Dưới 48 giờ' },
  ],
  // Rời kèo dưới 48 giờ: trừ điểm Fair Play
  lateLeaveFairPlay: 10,
  // Chủ kèo hủy kèo: trừ điểm Fair Play; người tham gia được hoàn 100% và nhận mã giảm giá
  hostCancelFairPlay: 10,
  hostCancelVoucherPercent: 5,
  // Không cho rời kèo trong vòng N giờ trước giờ chơi
  leaveBlockHours: 2,
  // Trễ check-in quá N phút coi như vắng mặt, trừ điểm Fair Play
  checkInGraceMinutes: 15,
  noShowFairPlay: 10,
  // Môn đồng đội: bắt buộc ghép kèo theo đội (Team vs Team). Tiền sân chia đôi cho 2 đội trưởng, không chia tiền trong đội.
  // Các môn khác (cầu lông, pickleball, tennis…) chọn đánh đơn 1 vs 1 hoặc đôi 2 vs 2.
  teamSportKeys: ['football', 'basketball', 'volleyball'],
}

// Bậc hoàn áp dụng khi còn `hoursLeft` giờ tới giờ chơi (không rõ giờ chơi thì null)
export function lfgRefundTier(hoursLeft) {
  if (!Number.isFinite(hoursLeft)) return null
  return LFG_POLICY.refundTiers.find((tier) => hoursLeft >= tier.minHours) || LFG_POLICY.refundTiers[LFG_POLICY.refundTiers.length - 1]
}
