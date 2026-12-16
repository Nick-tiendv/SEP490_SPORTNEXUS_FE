import { get, putWithMessage } from '../owner/request.js'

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
