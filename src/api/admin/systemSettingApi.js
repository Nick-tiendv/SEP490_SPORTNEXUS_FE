import { get, post, putWithMessage } from '../owner/request.js'

// Cấu hình quy tắc thời gian / tiền của hệ thống: GET /api/v1/admin/system-settings
// data: [{ group, groupLabel, items: [{ key, label, unit, value, defaultValue, min, max, isInteger, updatedAt, updatedById }] }]
export const getSystemSettings = async () => {
  const data = await get('/api/v1/admin/system-settings')
  return Array.isArray(data) ? data : []
}

// PUT /api/v1/admin/system-settings { values: { key: số } }: chỉ gửi key đã đổi, áp dụng ngay.
// BE kiểm tra các key có hợp nhau không (mốc hủy giảm dần, nạp tối thiểu ≤ tối đa...) và trả 400 kèm message.
// Thành công trả lại toàn bộ nhóm cấu hình mới.
export const updateSystemSettings = values => putWithMessage('/api/v1/admin/system-settings', { values })

// POST /api/v1/admin/system-settings/elo-preview { values: { key nhóm ELO: số } } ({} = số liệu hiện tại), không lưu gì.
// { ranks: [{ rank, from, playersBefore, playersAfter, teamsBefore, teamsAfter }] (5 hạng thấp → cao), playersChanged, teamsChanged,
//   samples: [{ gap, favoriteWinPercent, favoriteWinDelta, underdogWinDelta }] (chênh 0, 100, ... 400 Elo) }. Số mâu thuẫn → 400 kèm message
export const previewEloSettings = values => post('/api/v1/admin/system-settings/elo-preview', { values })
