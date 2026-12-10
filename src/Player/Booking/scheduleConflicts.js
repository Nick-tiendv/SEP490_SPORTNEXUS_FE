import { confirmDialog } from '../../components/common/confirm.js'
import { checkScheduleConflicts } from '../../api/player/bookingApi.js'

const clock = (value) => (value ? new Date(value).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' }) : '—')
const day = (value) => (value ? new Date(value).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '')

// Trước mọi lần đặt sân: POST /bookings/schedule-conflicts với cùng body.
// Không trùng → true. Trùng → popup "Trùng khung giờ", trả true khi người dùng bấm "Tiếp tục đặt".
// Lỗi kiểm tra (400/404) ném ra để nơi gọi hiện message như lỗi đặt sân.
export async function confirmNoScheduleConflict(payload) {
  const result = await checkScheduleConflicts(payload)
  if (!result.hasConflict) return true
  const lines = result.conflicts.map((c) =>
    `• ${c.type === 'LFG' ? 'Kèo' : 'Đơn đặt sân'}: ${[c.facilityName, c.courtName].filter(Boolean).join(' - ')}, ${clock(c.startTime)} - ${clock(c.endTime)} ${day(c.startTime)}`)
  return confirmDialog(
    [result.message || 'Bạn đã có suất đặt khung giờ này. Bạn có muốn tiếp tục đặt không?', ...lines].join('\n'),
    { title: 'Trùng khung giờ', confirmLabel: 'Tiếp tục đặt', cancelLabel: 'Hủy', danger: false },
  )
}
