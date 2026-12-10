import apiClient, { normalizeApiError } from '../apiClient.js'

/**
 * Mọi vé QR của tôi (đặt sân, kèo LFG, giải đấu), kể cả vé đã quét / hết hạn / bị hủy, sắp theo giờ chơi.
 * GET /api/v1/checkin/my-tickets → [{ ticketType (BOOKING | LFG | TOURNAMENT), refId, title, facilityName, courtName,
 * startTime, endTime, qrCode (null khi PENDING_PAYMENT), isCheckedIn, status (ACTIVE | PENDING_PAYMENT | CHECKED_IN | EXPIRED | CANCELLED) }]
 */
export async function getMyTickets() {
  try {
    const data = (await apiClient.get('/api/v1/checkin/my-tickets')).data?.data
    return Array.isArray(data) ? data : []
  } catch (error) {
    throw normalizeApiError(error)
  }
}

/**
 * Lịch sử check-in của tôi (vé đặt sân, kèo LFG, giải đấu), mới nhất trước
 * GET /api/v1/checkin/history?type=BOOKING|LFG|TOURNAMENT&page=&pageSize=
 * @returns {Promise<{ items: Array, totalItems: number }>}
 */
export async function getMyCheckInHistory({ type, page = 1, pageSize = 20 } = {}) {
  try {
    const params = { page, pageSize }
    if (type) params.type = type
    const response = await apiClient.get('/api/v1/checkin/history', { params })
    const data = response.data?.data || {}
    return { items: Array.isArray(data.items) ? data.items : [], totalItems: Number(data.totalItems) || 0 }
  } catch (error) {
    throw normalizeApiError(error)
  }
}
