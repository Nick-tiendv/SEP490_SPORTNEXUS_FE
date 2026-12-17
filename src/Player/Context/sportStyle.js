import { sportMetaOf } from '../LFG/lfgSuggestionEngine.js'

// Biến màu của môn (lấy từ danh mục môn) cho nhãn / chip / thẻ ở các trang Player.
// CSS đọc var(--sport) (màu đậm, dùng cho chữ / nền khi chọn) và var(--sport-bg) (màu nhạt, dùng làm nền).
export const sportStyle = (key) => {
  const meta = sportMetaOf(key)
  return { '--sport': meta.color, '--sport-bg': meta.bgColor }
}
