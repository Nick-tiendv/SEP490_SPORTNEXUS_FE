import { del, get, getList, path, post, put, putWithMessage } from '../owner/request.js'

// ---------- Admin kiểm soát Elo: /api/v1/admin/ratings ----------
// SkillAssessmentResponse: id, userId, fullName, sportCategoryId, sportName, score, computedRating, assignedRating,
// skillLevel, flags[], evidenceUrls[], evidenceStatus (NONE | PENDING | APPROVED | REJECTED), reviewNote, createdAt
// evidenceStatus: ALL (mọi khảo sát) | NONE | PENDING | APPROVED | REJECTED; userId / sportCategoryId để lọc
export const listAssessments = async (evidenceStatus = 'PENDING', { userId, sportCategoryId } = {}) => {
  const data = await get('/api/v1/admin/ratings/assessments', { evidenceStatus, userId, sportCategoryId })
  return Array.isArray(data) ? data : data?.items || []
}
// Hồ sơ trình độ 1 người: { onboarding (khảo sát người chơi), ratings (Elo cá nhân / đội), assessments (mọi lần khảo sát toàn diện) }
export const getUserSkillProfile = userId => get(`/api/v1/admin/ratings/users/${path(userId)}`)

// ---------- Bộ câu hỏi khảo sát toàn diện (QĐ-E) ----------
// scoringRule: '' = tất cả | COMMON = câu chung | BADMINTON, ..., GENERIC = câu kỹ thuật của môn. Trả { formVersion, questions[] }
export const listSkillQuestions = scoringRule => get('/api/v1/admin/ratings/questions', scoringRule ? { scoringRule } : undefined)
// SkillQuestionRequest: code, text, type (SINGLE_CHOICE | SCALE_1_5), scoringRule (null = câu chung), maxPoints (SCALE_1_5),
// orderIndex, isActive, options[{ value, label, points }] (SINGLE_CHOICE)
export const createSkillQuestion = payload => post('/api/v1/admin/ratings/questions', payload)
export const updateSkillQuestion = (id, payload) => put(`/api/v1/admin/ratings/questions/${path(id)}`, payload)
export const deleteSkillQuestion = id => del(`/api/v1/admin/ratings/questions/${path(id)}`)
// Duyệt: Elo khởi đầu lên theo điểm khảo sát; từ chối: giữ Elo khởi đầu hiện tại
export const reviewAssessment = (assessmentId, { approve, note }) =>
  post(`/api/v1/admin/ratings/assessments/${path(assessmentId)}/review`, { approve, note: note || null })

// FlaggedRatingResponse: ratingId, ownerType, ownerId, ownerName, sportCategoryId, sportName, rating, ratedMatches, flagReason, flaggedAt
export const listFlaggedRatings = async () => (await getList('/api/v1/admin/ratings/flagged')).items
export const clearRatingFlag = (ratingId, note) => post(`/api/v1/admin/ratings/${path(ratingId)}/clear-flag`, { note: note || null })
// Phạt khai gian: đặt lại Elo (tùy chọn), trừ 20 Fair Play, khóa khảo sát môn này
export const penalizeRating = (ratingId, { newRating, reason, reportId }) =>
  post(`/api/v1/admin/ratings/${path(ratingId)}/penalize`, { newRating: newRating ?? null, reason, reportId: reportId || null })

// ---------- Danh sách Elo và đặt tay Elo ----------
// AdminRatingResponse: ratingId, ownerType (USER | TEAM), ownerId, ownerName, ownerEmail, sportCategoryId, sportName, ratingType,
// rating, rank, ratedMatches, isProvisional, position, isFlagged, flagReason, isAssessmentLocked, updatedAt. Elo cao trước, pageSize tối đa 100
export const listRatings = ({ search, sportCategoryId, ownerType, page = 1, pageSize = 20 } = {}) =>
  getList('/api/v1/admin/ratings', { search, sportCategoryId, ownerType, page, pageSize })
// RatingHistoryResponse: id, source (MATCH | FEEDBACK | ADMIN | ASSESSMENT), reason, tournamentName, ratingBefore, ratingAfter,
// delta, k, isReverted (true = đã hoàn lại vì kết quả trận bị sửa), createdAt. Mới nhất trước
export const getRatingHistory = (ratingId, { page = 1, pageSize = 20 } = {}) =>
  getList(`/api/v1/admin/ratings/${path(ratingId)}/history`, { page, pageSize })
// Đặt lại Elo (không phải phạt: không trừ Fair Play, không khóa khảo sát). rating: EloFloor..3000, reason bắt buộc ≤ 500 ký tự
// (người chơi đọc được trong thông báo). Trả message của BE, vd "Đã đổi Elo 1150 → 1350."
export const setRating = (ratingId, { rating, reason }) => putWithMessage(`/api/v1/admin/ratings/${path(ratingId)}`, { rating, reason })
