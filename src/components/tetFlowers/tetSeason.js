// Hoa Tết rơi dùng chung khoảng ngày với đồ Tết của cóc: sửa TET_SEASON trong mascotConfig.js
import { isTetSeason as inTetDates } from '../mascot/mascotConfig.js'

// So theo ngày địa phương. force: '1' ép hiện, '0' ép ẩn (tham số ?hoaTet= khi thử)
export function isTetSeason(date = new Date(), force = null) {
  if (force === '1') return true
  if (force === '0') return false
  return inTetDates(date)
}
