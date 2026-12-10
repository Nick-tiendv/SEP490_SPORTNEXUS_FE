import apiClient, { normalizeApiError } from '../apiClient.js'
import { reviewTarget } from '../../utils/facilityReview.js'

/**
 * Service quản lý đánh giá cơ sở và fair-play
 * Backend API:
 * - GET  /api/v1/fair-play/pending-ratings
 * - GET  /api/v1/facility-reviews/eligibility?bookingId= | lfgCardId= | tournamentId=
 * - POST /api/v1/facility-reviews
 * - GET  /api/v1/facility-reviews/my-reviews
 * - GET  /api/v1/facility-reviews/{reviewId}
 * - PUT  /api/v1/facility-reviews/{reviewId}
 * - DELETE /api/v1/facility-reviews/{reviewId}
 */

/**
 * Lấy danh sách các trận cần chấm điểm Fair Play
 * GET /api/v1/fair-play/pending-ratings
 * @returns {Promise<Array>}
 */
export async function getPendingFairPlayRatings() {
  try {
    const response = await apiClient.get('/api/v1/fair-play/pending-ratings')
    const body = response.data
    const data = body?.data || body?.result || body
    return Array.isArray(data) ? data : []
  } catch (error) {
    console.warn('[reviewApi] Lỗi lấy danh sách pending fair-play:', error)
    return []
  }
}

/**
 * Đánh giá Fair Play tôi đã chấm cho người khác (mới nhất trước)
 * GET /api/v1/fair-play/my-given-ratings?page=&pageSize=
 * @returns {Promise<{ items: Array, totalItems: number }>} item: revieweeName, revieweeAvatarUrl, facilityName, courtName, sportName,
 *   startTime, endTime, contextType (BOOKING | LFG), score, comment, isHidden, hiddenReason, createdAt
 */
export async function getMyGivenRatings(page = 1, pageSize = 10) {
  try {
    const response = await apiClient.get('/api/v1/fair-play/my-given-ratings', { params: { page, pageSize } })
    const data = response.data?.data ?? response.data
    return { items: Array.isArray(data?.items) ? data.items : [], totalItems: Number(data?.totalItems) || 0 }
  } catch (error) {
    throw normalizeApiError(error)
  }
}

/**
 * Kiểm tra được đánh giá 1 lượt chơi không (đã check-in và check-out, chưa đánh giá, không phải chủ sân)
 * GET /api/v1/facility-reviews/eligibility?bookingId= (hoặc lfgCardId= / tournamentId=, đúng 1 trong 3)
 * BE trả FacilityReviewEligibilityResponse { canReview, reason?, existingReviewId? }.
 * @param {{ bookingId?: string, lfgCardId?: string, tournamentId?: string }} target
 * @returns {Promise<{ isEligible: boolean, message: string, existingReviewId: string|null }>}
 */
export async function checkFacilityReviewEligibility(target) {
  const params = reviewTarget(target || {})
  if (!params) return { isEligible: false, message: '', existingReviewId: null }
  try {
    const response = await apiClient.get('/api/v1/facility-reviews/eligibility', { params })
    const data = response.data?.data ?? response.data?.result ?? response.data ?? {}
    return {
      isEligible: Boolean(data.canReview),
      message: data.reason || '',
      existingReviewId: data.existingReviewId || null,
    }
  } catch (error) {
    // Không tự cho phép khi lỗi: hiện lỗi để người dùng biết, BE vẫn kiểm tra lại khi gửi.
    const normalized = normalizeApiError(error)
    return { isEligible: false, message: normalized.message || 'Không kiểm tra được điều kiện đánh giá.', existingReviewId: null }
  }
}

/**
 * Gửi đánh giá sân cho 1 lượt chơi
 * POST /api/v1/facility-reviews { bookingId | lfgCardId | tournamentId (đúng 1), rating (1-5), comment? }
 * Không gửi facilityId nữa; gửi 2 id hoặc không có id nào BE trả 400.
 * @returns {Promise<Object>} MyFacilityReviewResponse
 */
export async function createFacilityReview(payload = {}) {
  const target = reviewTarget(payload)
  if (!target) throw new Error('Không xác định được lượt chơi cần đánh giá')
  if (!payload.rating) throw new Error('Vui lòng chọn số sao đánh giá sân')
  try {
    const response = await apiClient.post('/api/v1/facility-reviews', {
      ...target,
      rating: Number(payload.rating),
      comment: payload.comment ? String(payload.comment).trim() : '',
    })
    const body = response.data
    return body?.data || body?.result || body
  } catch (error) {
    throw normalizeApiError(error)
  }
}

/**
 * Lấy danh sách đánh giá sân của tôi
 * GET /api/v1/facility-reviews/my-reviews
 * @param {Object} [params]
 * @param {number} [params.page=1]
 * @param {number} [params.pageSize=10]
 * @returns {Promise<{ items: Array, totalItems: number }>}
 */
export async function getMyFacilityReviews(params = {}) {
  try {
    const response = await apiClient.get('/api/v1/facility-reviews/my-reviews', { params })
    const body = response.data
    const data = body?.data || body?.result || body
    if (data && Array.isArray(data.items)) return data
    if (Array.isArray(data)) return { items: data, totalItems: data.length }
    return { items: [], totalItems: 0 }
  } catch (error) {
    throw normalizeApiError(error)
  }
}

/**
 * Xem chi tiết 1 bài đánh giá cơ sở
 * GET /api/v1/facility-reviews/{reviewId}
 * @param {string} reviewId
 * @returns {Promise<Object>}
 */
export async function getFacilityReviewById(reviewId) {
  if (!reviewId) return null
  try {
    const response = await apiClient.get(`/api/v1/facility-reviews/${reviewId}`)
    const body = response.data
    return body?.data || body?.result || body
  } catch (error) {
    console.warn(`[reviewApi] Lỗi lấy chi tiết đánh giá ${reviewId}:`, error)
    throw normalizeApiError(error)
  }
}

/**
 * Cập nhật bài đánh giá sân
 * PUT /api/v1/facility-reviews/{reviewId}
 * @param {string} reviewId
 * @param {Object} payload
 * @param {number} payload.rating
 * @param {string} payload.comment
 * @returns {Promise<Object>}
 */
export async function updateFacilityReview(reviewId, payload) {
  if (!reviewId) throw new Error('reviewId không được để trống')
  try {
    const response = await apiClient.put(`/api/v1/facility-reviews/${reviewId}`, {
      rating: Number(payload.rating),
      comment: payload.comment ? String(payload.comment).trim() : '',
    })
    const body = response.data
    return body?.data || body?.result || body
  } catch (error) {
    console.warn(`[reviewApi] Lỗi cập nhật đánh giá ${reviewId}:`, error)
    throw normalizeApiError(error)
  }
}

/**
 * Xóa bài đánh giá sân
 * DELETE /api/v1/facility-reviews/{reviewId}
 * @param {string} reviewId
 * @returns {Promise<boolean>}
 */
export async function deleteFacilityReview(reviewId) {
  if (!reviewId) return false
  try {
    await apiClient.delete(`/api/v1/facility-reviews/${reviewId}`)
    return true
  } catch (error) {
    console.warn(`[reviewApi] Lỗi xóa đánh giá ${reviewId}:`, error)
    throw normalizeApiError(error)
  }
}

export default {
  getPendingFairPlayRatings,
  checkFacilityReviewEligibility,
  createFacilityReview,
  getMyFacilityReviews,
  getFacilityReviewById,
  updateFacilityReview,
  deleteFacilityReview,
}
