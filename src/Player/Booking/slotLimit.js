// BE: mỗi lần giữ chỗ / đặt sân tối đa 24 ca (POST /bookings/hold, POST /bookings).
export const MAX_SLOTS_PER_BOOKING = 24

export const tooManySlotsText = (count) =>
  `Mỗi lần đặt tối đa ${MAX_SLOTS_PER_BOOKING} ca (bạn đang chọn ${count} ca). Vui lòng bỏ bớt ca hoặc đặt thành nhiều lần.`
