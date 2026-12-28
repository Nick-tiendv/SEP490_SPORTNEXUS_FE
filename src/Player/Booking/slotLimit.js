import { getRules } from '../../utils/systemRules.js'

// Mỗi lần giữ chỗ / đặt sân tối đa N ca (POST /bookings/hold, POST /bookings); Admin chỉnh BookingMaxSlotsPerOrder.
export const maxSlotsPerBooking = () => getRules().BookingMaxSlotsPerOrder

export const tooManySlotsText = (count) =>
  `Mỗi lần đặt tối đa ${maxSlotsPerBooking()} ca (bạn đang chọn ${count} ca). Vui lòng bỏ bớt ca hoặc đặt thành nhiều lần.`
