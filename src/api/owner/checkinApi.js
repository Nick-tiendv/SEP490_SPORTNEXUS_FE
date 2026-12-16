import apiClient from '../apiClient.js'
import { path, postWithMessage, unwrap } from './request.js'

// Quét mã QR vé (BK-… / LFG-… / TN-…, gửi nguyên chuỗi) tại cơ sở: POST /api/v1/checkin/scan { facilityId, qrCode }.
// Quét là check-in luôn. Trả kèm message của BE vì nó mô tả kết quả (Booking / LFG, số tiền chuyển...).
export async function scanQrCode({ facilityId, qrCode }) {
  const body = (await apiClient.post('/api/v1/checkin/scan', { facilityId, qrCode })).data
  return { data: unwrap(body), message: body?.message || '' }
}

// Kiểm tra vé trước khi check-in (không check-in, không chuyển tiền): POST /api/v1/checkin/preview { facilityId, qrCode }.
// data: { canCheckIn, reason, ticketType (BOOKING | LFG | TOURNAMENT), userId, fullName, avatarUrl, ticket }.
// Nhận ra chủ vé nhưng chưa check-in được vẫn 200 (canCheckIn false + reason); mã sai / hết hạn → 400 / 403.
export async function previewQrCode({ facilityId, qrCode }) {
  const body = (await apiClient.post('/api/v1/checkin/preview', { facilityId, qrCode })).data
  return { data: unwrap(body), message: body?.message || '' }
}

// Check-out bằng QR khi khách rời sân (cùng mã vé đã check-in): POST /api/v1/checkin/check-out { facilityId, qrCode }.
// message mô tả kết quả (giờ ra, số phút lố, phút miễn phí, phụ phí). data: { bookingId, actualEndAt, overtimeMinutes,
// billableMinutes, overtimeFee, overtimeSource }. Phụ phí thu tại quầy, không trừ ví. Vé giải đấu → 400.
export const checkOutQrCode = ({ facilityId, qrCode }) => postWithMessage('/api/v1/checkin/check-out', { facilityId, qrCode })

// Khách không quét check-out: chủ sân ghi nhận giờ ra thực tế (ISO có múi giờ, vd 2026-12-15T21:25:00+07:00).
// POST /api/v1/checkin/bookings/{bookingId}/overtime { actualEndAt }. Ca đã quét QR check-out thì BE từ chối.
export const recordBookingOvertime = (bookingId, actualEndAt) =>
  postWithMessage(`/api/v1/checkin/bookings/${path(bookingId)}/overtime`, { actualEndAt })

// Check-in thủ công. Không truyền participantUserId thì check-in cả nhóm (không gồm người chơi kèo LFG).
// participantUserId = userId người chơi kèo LFG → điểm danh tay vé kèo. Trả { data, message }.
export const checkInBooking = (bookingId, { participantUserId = null, checkInAllParticipants = true } = {}) =>
  postWithMessage(`/api/v1/bookings/owner/${path(bookingId)}/check-in`, { participantUserId, checkInAllParticipants })
