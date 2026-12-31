// Logic màn Quản lý AI (không phụ thuộc React): nhãn, kiểm tra form theo AiKnowledgeEntryRequest, chèn biến {{Tên}}.

export const MAX_TITLE = 255
export const MAX_CONTENT = 4000

// Bốn loại nội dung của trợ lý (kind)
export const KINDS = {
  ANSWER: { tab: 'Câu trả lời soạn sẵn', noun: 'câu trả lời', title: 'Câu hỏi mẫu', content: 'Câu trả lời',
    hint: 'AI hiểu câu hỏi cùng ý thì gửi đúng nguyên văn câu trả lời này, giữ cả link và số điện thoại.' },
  KNOWLEDGE: { tab: 'Kiến thức', noun: 'mục kiến thức', title: 'Chủ đề', content: 'Nội dung',
    hint: 'AI đọc phần này để tự viết câu trả lời: quy định, cách làm trên SportNexus.' },
  GREETING: { tab: 'Lời chào', noun: 'lời chào', title: 'Tên gọi (người dùng không thấy)', content: 'Lời chào',
    hint: 'Hiện khi người dùng mở chat. Chỉ có 1 lời chào: sửa hoặc tắt được, không xóa.' },
  SUGGESTION: { tab: 'Câu gợi ý', noun: 'câu gợi ý', title: 'Câu gợi ý', content: null,
    hint: 'Nút bấm nhanh ở màn chat trống, sắp theo thứ tự hiển thị.' },
}

// Ý định câu hỏi BE phân loại (AiAssistantService), dùng cho thống kê
export const INTENT_LABELS = {
  SEARCH_COURT: 'Tìm sân',
  SEARCH_LFG: 'Tìm kèo',
  SEARCH_TOURNAMENT: 'Tìm giải',
  CREATE_LFG: 'Tạo kèo',
  APP_HELP: 'Hỏi cách dùng, quy định',
  OTHER: 'Khác',
}
export const intentLabel = intent => INTENT_LABELS[String(intent || '').toUpperCase()] || intent || 'Không rõ'

export const QUESTION_TYPES = [
  ['', 'Tất cả'],
  ['UNANSWERED', 'Chưa trả lời được'],
  ['DISLIKED', 'Bị chê'],
]

// Kiểm tra trước khi gửi (BE kiểm tra lại, trùng tiêu đề BE trả 409). Trả '' nếu hợp lệ.
export function validateEntry(kind, { title, content }) {
  const meta = KINDS[kind]
  if (!String(title || '').trim()) return `Vui lòng nhập ${meta.title.toLowerCase().replace(/ \(.*\)$/, '')}.`
  if (title.trim().length > MAX_TITLE) return `${meta.title.replace(/ \(.*\)$/, '')} tối đa ${MAX_TITLE} ký tự.`
  if (meta.content) {
    if (!String(content || '').trim()) return `Vui lòng nhập ${meta.content.toLowerCase()}.`
    if (content.trim().length > MAX_CONTENT) return `${meta.content} tối đa ${MAX_CONTENT.toLocaleString('vi-VN')} ký tự.`
  }
  return ''
}

// Chèn {{name}} vào vị trí con trỏ của ô nội dung; trả { text, cursor }
export function insertPlaceholder(text, name, start = text.length, end = start) {
  const token = `{{${name}}}`
  return { text: text.slice(0, start) + token + text.slice(end), cursor: start + token.length }
}

// Mục có sẵn của hệ thống mà Admin đã sửa: hiện nút "Khôi phục mặc định"
export const canRestoreDefault = entry =>
  entry?.defaultContent != null && (entry.content !== entry.defaultContent || (entry.defaultTitle != null && entry.title !== entry.defaultTitle))

// Ngày yyyy-MM-dd theo giờ Việt Nam, lùi `daysAgo` ngày
export function vnDateKey(daysAgo = 0, now = new Date()) {
  const date = new Date(now.getTime() - daysAgo * 86400000)
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })
}

export const formatCount = value => Number(value || 0).toLocaleString('vi-VN')
export const formatDateTime = value => (value ? new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' }) : '')
