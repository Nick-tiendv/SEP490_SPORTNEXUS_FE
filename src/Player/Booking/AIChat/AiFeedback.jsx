// AiFeedback.jsx — Nút thích / không thích dưới câu trả lời của trợ lý (PUT /api/v1/ai/messages/{id}/feedback).
// Bấm lại nút đang chọn là bỏ chấm. Câu bị chê sẽ vào danh sách Admin xem lại (không kèm tên người hỏi).
import { useState } from 'react'
import { toast } from 'sonner'
import { setAiMessageFeedback } from '../../../api/player/aiApi.js'

export default function AiFeedback({ msg, setMessages }) {
  const [saving, setSaving] = useState(false)
  if (msg.sender !== 'bot' || !msg.messageId) return null
  const current = msg.feedback || null
  const update = (feedback) => setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, feedback } : m)))
  const choose = async (value) => {
    const next = current === value ? null : value
    setSaving(true)
    update(next)
    try {
      await setAiMessageFeedback(msg.messageId, next)
    } catch (err) {
      update(current)
      toast.error(err?.message || 'Chưa lưu được đánh giá, vui lòng thử lại.')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="snx-ai-feedback" role="group" aria-label="Đánh giá câu trả lời">
      <button type="button" aria-pressed={current === 'LIKE'} disabled={saving} onClick={() => choose('LIKE')} title="Câu trả lời hữu ích" aria-label="Câu trả lời hữu ích">
        <span className="material-symbols-outlined" aria-hidden="true">thumb_up</span>
      </button>
      <button type="button" aria-pressed={current === 'DISLIKE'} disabled={saving} onClick={() => choose('DISLIKE')} title="Câu trả lời chưa đúng" aria-label="Câu trả lời chưa đúng">
        <span className="material-symbols-outlined" aria-hidden="true">thumb_down</span>
      </button>
    </div>
  )
}
