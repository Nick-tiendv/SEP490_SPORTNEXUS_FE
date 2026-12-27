import apiClient from '../apiClient.js'
import { del, get, getList, pick, post, put, unwrap } from '../owner/request.js'

const ENDPOINT = '/api/v1/notifications'

// Chuẩn hóa một thông báo từ backend (swagger chưa mô tả schema nên thử nhiều tên field).
export const toNotification = raw => ({
  id: String(pick(raw, 'id', 'notificationId') ?? ''),
  type: String(pick(raw, 'type', 'notificationType', 'category') || 'system').toLowerCase(),
  title: pick(raw, 'title', 'subject') || 'Thông báo',
  message: pick(raw, 'body', 'message') || '',
  read: Boolean(pick(raw, 'isRead', 'read')),
  createdAt: pick(raw, 'createdAt', 'sentAt', 'createdDate') || null,
  referenceType: String(pick(raw, 'referenceType') || '').toUpperCase(),
  referenceId: pick(raw, 'referenceId') || '',
  // Thông báo giải đấu nói về đúng 1 trận (referenceId vẫn là id giải); rỗng với thông báo cũ
  matchId: pick(raw, 'matchId') || '',
})

// GET /api/v1/notifications?Type&UnreadOnly&Page&PageSize
export async function getNotifications({ type, unreadOnly, page = 1, pageSize = 30 } = {}) {
  const { items, total } = await getList(ENDPOINT, { Type: type, UnreadOnly: unreadOnly, Page: page, PageSize: pageSize })
  return { items: items.map(toNotification), total }
}
// GET /api/v1/notifications/unread-count
export async function getUnreadCount() {
  const data = await get(`${ENDPOINT}/unread-count`)
  return Number(typeof data === 'object' ? pick(data, 'total') : data) || 0
}
export const markNotificationRead = id => put(`${ENDPOINT}/${encodeURIComponent(id)}/read`)
export const markAllNotificationsRead = () => put(`${ENDPOINT}/read-all`)
export const deleteNotification = id => del(`${ENDPOINT}/${encodeURIComponent(id)}`)
// BE chỉ xóa các thông báo đã đọc
export const deleteReadNotifications = () => del(ENDPOINT)
// Tên hiển thị cho mã nhóm thông báo BE trả về. Mã lạ thì hiện nguyên mã.
const NOTIFICATION_TYPE_LABELS = {
  BOOKING: 'Đặt sân & lịch chơi',
  LFG: 'Kèo ghép trận (LFG)',
  TEAM: 'Đội',
  TOURNAMENT: 'Giải đấu',
  REVIEW: 'Đánh giá & Fair Play',
  COMMUNITY: 'Cộng đồng',
  WALLET: 'Ví & giao dịch',
  REPORT: 'Báo cáo & khiếu nại',
  SYSTEM: 'Thông báo hệ thống',
}
// NotificationSettingsResponse: { types: [{ type, enabled, mandatory }] }
const toSettingTypes = data => (Array.isArray(data?.types) ? data.types : [])
  .filter(item => item?.type)
  .map(item => {
    const type = String(item.type).toUpperCase()
    return { type, label: NOTIFICATION_TYPE_LABELS[type] || type, enabled: item.enabled !== false, mandatory: Boolean(item.mandatory) }
  })
// GET /api/v1/notifications/settings → danh sách nhóm kèm trạng thái bật / tắt
export const getNotificationSettings = async () => toSettingTypes(await get(`${ENDPOINT}/settings`))
// PUT /api/v1/notifications/settings { disabledTypes }: gửi các nhóm đang tắt (trừ nhóm bắt buộc)
export const updateNotificationSettings = async types => toSettingTypes(await put(`${ENDPOINT}/settings`, {
  disabledTypes: types.filter(item => !item.enabled && !item.mandatory).map(item => item.type),
}))

// ---------- Thiết bị nhận thông báo đẩy: /api/v1/notifications/devices ----------
// RegisterDeviceRequest: token (FCM), platform (web | android | ios)
export const registerDeviceToken = ({ token, platform = 'web' }) => post(`${ENDPOINT}/devices`, { token, platform })
export const unregisterDeviceToken = async ({ token }) => unwrap((await apiClient.delete(`${ENDPOINT}/devices`, { data: { token } })).data)
