import { useRef, useState } from 'react'
import { Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { confirmDialog } from '../../components/common/confirm.js'
import { DemoDialog } from '../Users/UserDialogs.jsx'
import { createAiEntry, deleteAiEntry, updateAiEntry } from '../../api/admin/aiAdminApi.js'
import { KINDS, MAX_CONTENT, MAX_TITLE, canRestoreDefault, formatCount, formatDateTime, insertPlaceholder, validateEntry } from './aiAdminHelpers.js'

const noop = () => {}

// Thêm / sửa một nội dung. entry = null là thêm mới; prefillTitle: câu hỏi điền sẵn từ tab Cần xem lại.
export function AiEntryForm({ kind, entry, prefillTitle = '', placeholders, onClose, onDone }) {
  const meta = KINDS[kind]
  const [values, setValues] = useState(() => ({
    title: entry?.title ?? prefillTitle, content: entry?.content ?? '', isActive: entry?.isActive ?? true,
    displayOrder: entry?.displayOrder != null ? String(entry.displayOrder) : '',
  }))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const contentRef = useRef(null)
  const change = (name, value) => { setValues(current => ({ ...current, [name]: value })); setError('') }

  const insert = name => {
    if (!name) return
    const el = contentRef.current
    const { text, cursor } = insertPlaceholder(values.content, name, el?.selectionStart ?? values.content.length, el?.selectionEnd ?? values.content.length)
    change('content', text)
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(cursor, cursor) })
  }

  const submit = async event => {
    event.preventDefault()
    const issue = validateEntry(kind, values)
    if (issue) { setError(issue); return }
    const body = {
      title: values.title.trim(), content: meta.content ? values.content.trim() : (values.content.trim() || null), isActive: values.isActive,
      ...(kind === 'SUGGESTION' && values.displayOrder !== '' ? { displayOrder: Number(values.displayOrder) } : {}),
    }
    setSubmitting(true)
    try {
      const { message } = entry ? await updateAiEntry(entry.id, body) : await createAiEntry({ kind, ...body })
      onDone(message || (entry ? 'Đã lưu thay đổi.' : `Đã thêm ${meta.noun}.`))
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return <DemoDialog title={`${entry ? 'Sửa' : 'Thêm'} ${meta.noun}`} onClose={submitting ? noop : onClose}>
    <form onSubmit={submit} className="users-form ai-entry-form" noValidate>
      <p className="ai-hint">{meta.hint}</p>
      <label>{meta.title}<input value={values.title} onChange={event => change('title', event.target.value)} maxLength={MAX_TITLE} autoComplete="off" required /></label>
      {meta.content && <label>{meta.content}
        <textarea ref={contentRef} rows={kind === 'KNOWLEDGE' ? 9 : 6} value={values.content} onChange={event => change('content', event.target.value)} maxLength={MAX_CONTENT} />
        <span className="ai-content-tools">
          {placeholders.length > 0 && <select value="" onChange={event => insert(event.target.value)} aria-label="Chèn số liệu">
            <option value="">Chèn số liệu…</option>
            {placeholders.map(item => <option key={item.name} value={item.name}>{item.label} ({item.value}{item.unit ? ` ${item.unit}` : ''})</option>)}
          </select>}
          <small className="ai-hint">{formatCount(values.content.length)} / {formatCount(MAX_CONTENT)} ký tự. Số liệu chèn vào sẽ tự đổi theo quy tắc đang áp dụng.</small>
        </span>
      </label>}
      {kind === 'SUGGESTION' && <label>Thứ tự hiển thị (không bắt buộc)<input type="number" min={0} value={values.displayOrder} onChange={event => change('displayOrder', event.target.value)} placeholder="Bỏ trống = xếp cuối" /></label>}
      <label className="ai-check"><input type="checkbox" checked={values.isActive} onChange={event => change('isActive', event.target.checked)} />Đang bật</label>
      {error && <p className="users-form-error" role="alert">{error}</p>}
      <footer><button type="button" className="users-button" onClick={onClose} disabled={submitting}>Hủy</button><button type="submit" className="users-button primary" disabled={submitting}>{submitting ? 'Đang lưu…' : entry ? 'Lưu thay đổi' : `Thêm ${meta.noun}`}</button></footer>
    </form>
  </DemoDialog>
}

// Danh sách nội dung một loại: công tắc từng mục, sửa, xóa, khôi phục mặc định.
export default function AiEntries({ kind, entries, loading, error, placeholders, onChanged }) {
  const meta = KINDS[kind]
  const [dialog, setDialog] = useState(null) // { entry } — entry null = thêm mới
  const [busyId, setBusyId] = useState(null)
  const list = kind === 'SUGGESTION' ? [...entries].sort((a, b) => a.displayOrder - b.displayOrder) : entries
  const done = message => { setDialog(null); toast.success(message); onChanged() }

  const run = async (entry, task, success) => {
    setBusyId(entry.id)
    try {
      const { message } = await task()
      toast.success(message || success)
      onChanged()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusyId(null)
    }
  }
  // PUT cần gửi đủ title và content
  const toggle = entry => run(entry, () => updateAiEntry(entry.id, { title: entry.title, content: entry.content, isActive: !entry.isActive }), entry.isActive ? 'Đã tắt.' : 'Đã bật.')
  const restore = async entry => {
    if (!(await confirmDialog(`Khôi phục ${meta.noun} "${entry.defaultTitle || entry.title}" về nội dung mặc định của hệ thống?`, { confirmLabel: 'Khôi phục', danger: false }))) return
    run(entry, () => updateAiEntry(entry.id, { title: entry.defaultTitle || entry.title, content: entry.defaultContent }), 'Đã khôi phục mặc định.')
  }
  const remove = async entry => {
    if (!(await confirmDialog(`Xóa ${meta.noun} "${entry.title}"? Không thể hoàn tác.`, { confirmLabel: 'Xóa' }))) return
    run(entry, () => deleteAiEntry(entry.id), 'Đã xóa.')
  }

  return <section className="ai-entries" aria-label={meta.tab}>
    <header className="ai-section-head">
      <div><h2>{meta.tab}</h2><p>{meta.hint}</p></div>
      {kind !== 'GREETING' && <button type="button" className="users-button primary" onClick={() => setDialog({ entry: null })}><Plus size={13} />Thêm {meta.noun}</button>}
    </header>
    {error && <p className="users-form-error" role="alert">{error}</p>}
    {loading && !list.length && <p className="ai-muted">Đang tải…</p>}
    {!loading && !error && !list.length && <p className="ai-muted">Chưa có {meta.noun} nào.</p>}
    <ul className="ai-entry-list">
      {list.map(entry => <li key={entry.id} className={entry.isActive ? '' : 'is-off'}>
        <div className="ai-entry-main">
          <div className="ai-entry-title">
            <strong>{entry.title}</strong>
            {!entry.isActive && <span className="admin-badge admin-badge--neutral">Đang tắt</span>}
            {entry.defaultContent == null && kind !== 'SUGGESTION' && <span className="admin-badge admin-badge--info">Admin thêm</span>}
          </div>
          {kind !== 'SUGGESTION' && <p className="ai-entry-content">{entry.renderedContent || entry.content}</p>}
          <small className="ai-muted">
            {kind === 'ANSWER' && <>Đã dùng {formatCount(entry.usedCount)} lần · </>}
            {kind === 'SUGGESTION' && <>Thứ tự {entry.displayOrder} · </>}
            Cập nhật {formatDateTime(entry.updatedAt)}
          </small>
        </div>
        <div className="ai-entry-actions">
          <button type="button" role="switch" aria-checked={entry.isActive} className={`ai-switch${entry.isActive ? ' on' : ''}`} disabled={busyId === entry.id} onClick={() => toggle(entry)} aria-label={`${entry.isActive ? 'Tắt' : 'Bật'} ${entry.title}`}><span /></button>
          <button type="button" className="users-button" onClick={() => setDialog({ entry })} aria-label={`Sửa ${entry.title}`}><Pencil size={13} />Sửa</button>
          {canRestoreDefault(entry) && <button type="button" className="users-button" disabled={busyId === entry.id} onClick={() => restore(entry)}><RotateCcw size={13} />Khôi phục mặc định</button>}
          {kind !== 'GREETING' && <button type="button" className="users-button ai-danger" disabled={busyId === entry.id} onClick={() => remove(entry)} aria-label={`Xóa ${entry.title}`}><Trash2 size={13} /></button>}
        </div>
      </li>)}
    </ul>
    {dialog && <AiEntryForm kind={kind} entry={dialog.entry} placeholders={placeholders} onClose={() => setDialog(null)} onDone={done} />}
  </section>
}
