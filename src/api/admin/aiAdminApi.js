import { clean, delWithMessage, get, getList, path, post, postWithMessage, putWithMessage } from '../owner/request.js'

// Quản lý trợ lý AI (Admin): /api/v1/admin/ai. Bật / tắt và giới hạn dùng PUT /api/v1/admin/system-settings (nhóm AI).
const BASE = '/api/v1/admin/ai'

// AiKnowledgeEntryResponse: id, kind (KNOWLEDGE | ANSWER | GREETING | SUGGESTION), title, content (còn nguyên {{Biến}}),
// renderedContent (đã thay số), isActive, displayOrder, defaultTitle, defaultContent (null = Admin tự thêm), usedCount, updatedAt
// kind bỏ trống = tất cả, gồm cả mục đang tắt
export const getAiEntries = async kind => {
  const data = await get(`${BASE}/entries`, clean({ kind }))
  return Array.isArray(data) ? data : []
}
// { kind, title, content, isActive?, displayOrder? }; kind chỉ gửi khi thêm (GREETING không thêm được)
export const createAiEntry = body => postWithMessage(`${BASE}/entries`, body)
// Gửi đủ title và content; không đổi được kind
export const updateAiEntry = (id, body) => putWithMessage(`${BASE}/entries/${path(id)}`, body)
export const deleteAiEntry = id => delWithMessage(`${BASE}/entries/${path(id)}`)

// Biến chèn được vào nội dung dạng {{name}}: [{ name, label, unit, value }]
export const getAiPlaceholders = async () => {
  const data = await get(`${BASE}/placeholders`)
  return Array.isArray(data) ? data : []
}

// Hỏi thử với nội dung đang bật (không lưu, chạy cả khi trợ lý đang tắt): { reply, intent, answerEntryId, answerTitle, isUnanswered }
export const testAiMessage = message => post(`${BASE}/test`, { message })

// Câu trợ lý chưa trả lời được / bị chê (không kèm người hỏi). type: UNANSWERED | DISLIKED | bỏ trống = cả hai
// items: messageId, question, answer, isUnanswered, feedback, reviewedAt, createdAt
export const getAiQuestions = ({ type, reviewed = false, page = 1, pageSize = 20 } = {}) =>
  getList(`${BASE}/questions`, { type, reviewed, page, pageSize })
// reviewed true = đã xử lý, false = đưa lại vào danh sách
export const reviewAiQuestion = (messageId, reviewed = true) => putWithMessage(`${BASE}/questions/${path(messageId)}/review`, { reviewed })

// Thống kê theo ngày Việt Nam (yyyy-MM-dd), bỏ trống = 30 ngày gần nhất, tối đa 366 ngày
// { from, to, questions, users, fixedAnswers, unanswered, likes, dislikes, pendingReview, intents: [{ intent, count }] }
export const getAiStats = ({ from, to } = {}) => get(`${BASE}/stats`, { from, to })
