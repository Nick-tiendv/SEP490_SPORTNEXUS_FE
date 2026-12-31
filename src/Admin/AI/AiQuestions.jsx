import { useEffect, useState } from 'react'
import { Check, PenLine, Undo2 } from 'lucide-react'
import { toast } from 'sonner'
import { getAiQuestions, reviewAiQuestion } from '../../api/admin/aiAdminApi.js'
import { QUESTION_TYPES, formatCount, formatDateTime } from './aiAdminHelpers.js'

const PAGE_SIZE = 20

// Câu trợ lý chưa trả lời được hoặc bị chê. Không kèm tên người hỏi; BE đã bỏ link, email, số điện thoại.
// onCompose(question): mở form Câu trả lời soạn sẵn với câu hỏi điền sẵn.
export default function AiQuestions({ onCompose, onReviewed }) {
  const [type, setType] = useState('')
  const [reviewed, setReviewed] = useState(false)
  const [page, setPage] = useState(1)
  const [reload, setReload] = useState(0)
  const [state, setState] = useState({ key: null, items: [], total: 0, totalPages: 1, error: '' })
  const [busyId, setBusyId] = useState(null)
  const key = `${type}|${reviewed}|${page}|${reload}`

  useEffect(() => {
    let cancelled = false
    getAiQuestions({ type, reviewed, page, pageSize: PAGE_SIZE })
      .then(data => { if (!cancelled) setState({ key, ...data, totalPages: data.totalPages || Math.max(1, Math.ceil(data.total / PAGE_SIZE)), error: '' }) })
      .catch(err => { if (!cancelled) setState({ key, items: [], total: 0, totalPages: 1, error: err.message }) })
    return () => { cancelled = true }
  }, [type, reviewed, page, key])
  const loading = state.key !== key

  const filter = (setter, value) => { setter(value); setPage(1) }
  const review = async item => {
    setBusyId(item.messageId)
    try {
      const { message } = await reviewAiQuestion(item.messageId, !reviewed)
      toast.success(message || (reviewed ? 'Đã đưa lại vào danh sách.' : 'Đã đánh dấu đã xử lý.'))
      setReload(value => value + 1)
      onReviewed?.()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusyId(null)
    }
  }

  return <section className="ai-questions" aria-label="Cần xem lại">
    <header className="ai-section-head">
      <div><h2>Cần xem lại</h2><p>Câu AI chưa trả lời được hoặc bị người dùng chê. Không kèm tên người hỏi; link, email và số điện thoại đã được bỏ.</p></div>
    </header>
    <div className="ai-filters">
      <div className="admin-segmented" role="group" aria-label="Lọc theo loại">
        {QUESTION_TYPES.map(([value, label]) => <button key={value || 'all'} type="button" className={type === value ? 'selected' : ''} aria-pressed={type === value} onClick={() => filter(setType, value)}>{label}</button>)}
      </div>
      <div className="admin-segmented" role="group" aria-label="Lọc theo trạng thái">
        {[[false, 'Chưa xử lý'], [true, 'Đã xử lý']].map(([value, label]) => <button key={label} type="button" className={reviewed === value ? 'selected' : ''} aria-pressed={reviewed === value} onClick={() => filter(setReviewed, value)}>{label}</button>)}
      </div>
    </div>
    {state.error && <p className="users-form-error" role="alert">{state.error}</p>}
    {loading && !state.items.length && <p className="ai-muted">Đang tải…</p>}
    {!loading && !state.error && !state.items.length && <p className="ai-muted">{reviewed ? 'Chưa có câu nào đã xử lý.' : 'Không còn câu nào cần xem lại.'}</p>}
    <ul className="ai-question-list">
      {state.items.map(item => <li key={item.messageId}>
        <div className="ai-question-meta">
          {item.isUnanswered && <span className="admin-badge admin-badge--warning">Chưa trả lời được</span>}
          {item.feedback === 'DISLIKE' && <span className="admin-badge admin-badge--danger">Bị chê</span>}
          <small className="ai-muted">{formatDateTime(item.createdAt)}{item.reviewedAt ? ` · xử lý ${formatDateTime(item.reviewedAt)}` : ''}</small>
        </div>
        <p className="ai-question-text"><span>Hỏi</span>{item.question || <em className="ai-muted">Không còn câu hỏi</em>}</p>
        <p className="ai-answer-text"><span>AI đã trả</span>{item.answer}</p>
        <div className="ai-entry-actions">
          {!reviewed && <button type="button" className="users-button" onClick={() => onCompose(item.question)}><PenLine size={13} />Soạn câu trả lời</button>}
          <button type="button" className="users-button" disabled={busyId === item.messageId} onClick={() => review(item)}>{reviewed ? <><Undo2 size={13} />Đưa lại danh sách</> : <><Check size={13} />Đã xử lý</>}</button>
        </div>
      </li>)}
    </ul>
    {state.totalPages > 1 && <nav className="ai-pager" aria-label="Phân trang câu hỏi">
      <button type="button" className="users-button" disabled={loading || page <= 1} onClick={() => setPage(page - 1)}>Trước</button>
      <span>Trang {page} / {state.totalPages} · {formatCount(state.total)} câu</span>
      <button type="button" className="users-button" disabled={loading || page >= state.totalPages} onClick={() => setPage(page + 1)}>Sau</button>
    </nav>}
  </section>
}
