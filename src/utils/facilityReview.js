// Đánh giá sân theo từng lượt chơi: BE nhận đúng 1 trong bookingId / lfgCardId / tournamentId
// (gửi 2 id hoặc không gửi id nào bị 400).
const TARGET_KEYS = ['bookingId', 'lfgCardId', 'tournamentId']

export function reviewTarget(source = {}) {
  const key = TARGET_KEYS.find((name) => source[name])
  return key ? { [key]: String(source[key]) } : null
}

const VN_TIME_ZONE = 'Asia/Ho_Chi_Minh'
const formatPlayedAt = (value) => {
  const date = new Date(value)
  if (!value || Number.isNaN(date.getTime())) return ''
  // Ghép tay "HH:mm dd/MM": dấu phân cách của vi-VN khác nhau giữa các môi trường (05/12 hoặc 05-12)
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: VN_TIME_ZONE, hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', hourCycle: 'h23' })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  )
  return `${parts.hour}:${parts.minute} ${parts.day}/${parts.month}`
}

// Dòng phụ dưới tên người đánh giá: "Sân 2 · 19:00 05/12" hoặc "Giải Tennis Tây Hồ".
// Đánh giá cũ không tìm được lượt chơi thì courtName / playedAt / tournamentName đều null → trả ''.
export function reviewPlayLine(review = {}) {
  if (review.tournamentName) return String(review.tournamentName)
  return [review.courtName, formatPlayedAt(review.playedAt)].filter(Boolean).join(' · ')
}

// Mỗi đánh giá sửa được 1 lần trong 48 giờ: editableUntil = null khi đã sửa (hoặc BE không trả).
export function canEditReview(review = {}, now = Date.now()) {
  const until = new Date(review.editableUntil || '').getTime()
  return Number.isFinite(until) && now < until
}

export const REVIEW_EDIT_ONCE_NOTE = 'Bạn chỉ được sửa đánh giá 1 lần, trong 48 giờ kể từ lúc đánh giá.'
export const REVIEW_DELETE_CONFIRM = 'Xóa đánh giá này? Xóa rồi sẽ không đánh giá lại lượt chơi này được nữa.'
