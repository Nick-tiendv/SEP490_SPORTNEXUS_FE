import { useEffect, useState } from 'react'
import { RefreshCw, Send } from 'lucide-react'
import { toast } from 'sonner'
import { confirmDialog } from '../../components/common/confirm.js'
import { getAiEntries, getAiPlaceholders, testAiMessage } from '../../api/admin/aiAdminApi.js'
import { getSystemSettings, updateSystemSettings } from '../../api/admin/systemSettingApi.js'
import AiEntries, { AiEntryForm } from './AiEntries.jsx'
import AiQuestions from './AiQuestions.jsx'
import AiStats from './AiStats.jsx'
import { intentLabel } from './aiAdminHelpers.js'
import '../Users/users.css'
import './ai.css'

const TABS = [
  ['questions', 'Cần xem lại'],
  ['ANSWER', 'Câu trả lời soạn sẵn'],
  ['KNOWLEDGE', 'Kiến thức'],
  ['greeting', 'Lời chào và gợi ý'],
  ['stats', 'Thống kê'],
]
const LIMIT_KEYS = ['AiMessagesPerMinute', 'AiResultCount']

// Bật / tắt và giới hạn của trợ lý: quy tắc nhóm AI trong Cài đặt hệ thống (nội bộ, đổi không gửi thông báo)
function AiSwitchBar() {
  const [items, setItems] = useState(null)
  const [draft, setDraft] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const apply = groups => {
    const list = (groups.find(group => group.group === 'AI')?.items) || []
    setItems(list)
    setDraft(Object.fromEntries(list.map(item => [item.key, String(item.value)])))
  }
  useEffect(() => {
    getSystemSettings().then(apply).catch(err => setError(err.message))
  }, [])

  const byKey = key => items?.find(item => item.key === key)
  const enabled = Number(byKey('AiEnabled')?.value) === 1
  const save = async values => {
    setSaving(true)
    try {
      const { data, message } = await updateSystemSettings(values)
      if (Array.isArray(data) && data.length) apply(data)
      toast.success(message || 'Đã lưu.')
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }
  const toggle = async () => {
    if (enabled && !(await confirmDialog('Tắt trợ lý AI? Người dùng sẽ không gửi được câu hỏi mới (vẫn xem được lịch sử). Khung Hỏi thử của Admin vẫn chạy.', { title: 'Tắt trợ lý AI', confirmLabel: 'Tắt trợ lý' }))) return
    save({ AiEnabled: enabled ? 0 : 1 })
  }
  const limits = LIMIT_KEYS.map(byKey).filter(Boolean)
  const changed = limits.filter(item => draft[item.key] !== String(item.value))
  const invalid = limits.find(item => {
    const value = Number(draft[item.key])
    return !Number.isInteger(value) || value < item.min || value > item.max
  })

  if (!items) return <div className="admin-card ai-switch-bar">{error ? <p className="users-form-error" role="alert">Không tải được cấu hình trợ lý: {error}</p> : <p className="ai-muted">Đang tải cấu hình…</p>}</div>
  return <div className="admin-card ai-switch-bar">
    <div className="ai-switch-main">
      <button type="button" role="switch" aria-checked={enabled} className={`ai-switch ai-switch--lg${enabled ? ' on' : ''}`} disabled={saving || !byKey('AiEnabled')} onClick={toggle} aria-label={enabled ? 'Tắt trợ lý AI' : 'Bật trợ lý AI'}><span /></button>
      <div><strong>{enabled ? 'Trợ lý AI đang hoạt động' : 'Trợ lý AI đang tắt'}</strong><p className="ai-muted">{enabled ? 'Lưu nội dung là áp dụng từ câu hỏi kế tiếp, không cần deploy lại.' : 'Người dùng chỉ xem được lịch sử trò chuyện. Hỏi thử vẫn chạy.'}</p></div>
    </div>
    <div className="ai-limits">
      {limits.map(item => <label key={item.key}>{item.label}
        <span className="ai-limit-input"><input type="number" min={item.min} max={item.max} value={draft[item.key] ?? ''} onChange={event => setDraft(current => ({ ...current, [item.key]: event.target.value }))} disabled={saving} />{item.unit}</span>
      </label>)}
      {changed.length > 0 && <button type="button" className="users-button primary" disabled={saving || Boolean(invalid)} onClick={() => save(Object.fromEntries(changed.map(item => [item.key, Number(draft[item.key])])))}>{saving ? 'Đang lưu…' : 'Lưu giới hạn'}</button>}
    </div>
    {invalid && <p className="users-form-error" role="alert">{invalid.label} phải từ {invalid.min} đến {invalid.max}.</p>}
    {error && <p className="users-form-error" role="alert">{error}</p>}
  </div>
}

// Hỏi thử với nội dung đang bật: không lưu lịch sử, không tìm sân / kèo / giải thật
function AiTestPanel() {
  const [message, setMessage] = useState('')
  const [state, setState] = useState({ loading: false, result: null, error: '' })
  const ask = async event => {
    event.preventDefault()
    const text = message.trim()
    if (!text || state.loading) return
    setState({ loading: true, result: null, error: '' })
    try {
      setState({ loading: false, result: { question: text, ...(await testAiMessage(text)) }, error: '' })
    } catch (err) {
      setState({ loading: false, result: null, error: err.message })
    }
  }
  const result = state.result
  return <aside className="admin-card ai-test" aria-label="Hỏi thử">
    <h2>Hỏi thử</h2>
    <p className="ai-muted">Dùng nội dung đang bật, không lưu vào lịch sử. Câu tìm sân / kèo / giải chỉ hiện câu dẫn.</p>
    <form onSubmit={ask}>
      <textarea rows={3} value={message} onChange={event => setMessage(event.target.value)} maxLength={1000} placeholder="VD: số tổng đài là gì?" aria-label="Câu hỏi thử" />
      <button type="submit" className="users-button primary" disabled={state.loading || !message.trim()}>{state.loading ? <><RefreshCw size={13} className="ai-spin" />Đang hỏi…</> : <><Send size={13} />Hỏi thử</>}</button>
    </form>
    {state.error && <p className="users-form-error" role="alert">{state.error}</p>}
    {result && <div className="ai-test-result">
      <p className="ai-question-text"><span>Hỏi</span>{result.question}</p>
      <p className="ai-answer-text"><span>Trả lời</span>{result.reply}</p>
      <div className="ai-question-meta">
        <span className="admin-badge admin-badge--neutral">{intentLabel(result.intent)}</span>
        {result.answerTitle ? <span className="admin-badge admin-badge--success">Câu soạn sẵn: {result.answerTitle}</span> : <span className="admin-badge admin-badge--neutral">AI tự viết</span>}
        {result.isUnanswered && <span className="admin-badge admin-badge--warning">Chưa trả lời được</span>}
      </div>
    </div>}
  </aside>
}

export default function AiManagement() {
  const [tab, setTab] = useState('questions')
  const [reload, setReload] = useState(0)
  const [entries, setEntries] = useState({ key: -1, list: [], error: '' })
  const [placeholders, setPlaceholders] = useState([])
  const [compose, setCompose] = useState(null) // câu hỏi điền sẵn khi soạn câu trả lời từ tab Cần xem lại

  useEffect(() => {
    let cancelled = false
    getAiEntries()
      .then(list => { if (!cancelled) setEntries({ key: reload, list, error: '' }) })
      .catch(err => { if (!cancelled) setEntries({ key: reload, list: [], error: err.message }) })
    return () => { cancelled = true }
  }, [reload])
  useEffect(() => {
    // Không tải được thì chỉ ẩn nút Chèn số liệu
    getAiPlaceholders().then(setPlaceholders).catch(() => setPlaceholders([]))
  }, [])

  const refresh = () => setReload(value => value + 1)
  const loading = entries.key !== reload
  const ofKind = kind => entries.list.filter(entry => entry.kind === kind)
  const listProps = kind => ({ kind, entries: ofKind(kind), loading, error: entries.error, placeholders, onChanged: refresh })

  return <div className="ai-page">
    <header className="admin-page-header ai-page-heading">
      <div><h1>Quản lý AI</h1><p>Sửa kiến thức, soạn câu trả lời cố định, xem câu AI chưa trả lời được và hỏi thử trợ lý.</p></div>
      <button type="button" className="users-button" onClick={refresh} disabled={loading}><RefreshCw size={13} />Làm mới</button>
    </header>
    <AiSwitchBar />
    <div className="ai-layout">
      <div className="admin-card ai-main">
        <div className="admin-tabs" role="tablist" aria-label="Nội dung trợ lý">
          {TABS.map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={tab === value} className={tab === value ? 'active' : ''} onClick={() => setTab(value)}>{label}</button>)}
        </div>
        <div className="ai-tab-body" role="tabpanel">
          {tab === 'questions' && <AiQuestions onCompose={question => setCompose(question)} />}
          {(tab === 'ANSWER' || tab === 'KNOWLEDGE') && <AiEntries {...listProps(tab)} />}
          {tab === 'greeting' && <><AiEntries {...listProps('GREETING')} /><AiEntries {...listProps('SUGGESTION')} /></>}
          {tab === 'stats' && <AiStats />}
        </div>
      </div>
      <AiTestPanel />
    </div>
    {compose != null && <AiEntryForm kind="ANSWER" entry={null} prefillTitle={compose} placeholders={placeholders}
      onClose={() => setCompose(null)} onDone={message => { setCompose(null); toast.success(message); refresh() }} />}
  </div>
}
