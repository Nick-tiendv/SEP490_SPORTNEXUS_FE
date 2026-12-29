import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Info, LoaderCircle, Lock, PlayCircle, RefreshCw, RotateCcw, Save, Search, TriangleAlert, X } from 'lucide-react'
import { toast } from 'sonner'
import { confirmDialog } from '../../components/common/confirm.js'
import { DemoDialog } from '../Users/UserDialogs.jsx'
import { runSettlements } from '../../api/admin/walletApi.js'
import { getSystemSettings, updateSystemSettings } from '../../api/admin/systemSettingApi.js'
import { loadRules } from '../../utils/systemRules.js'
import SettingPreview, { EloPreview } from './SettingPreviews.jsx'
import {
  FILTERS, GROUP_NOTES, PREVIEWS, durationHint, fieldError, formatHour, formatNumber, formatValue,
  isHourOfDay, isMoney, isToggle, matchesQuery, parseInput, sectionsOf, toText,
} from './settingsModel.js'
import '../Users/users.css'
import './settings.css'

const noop = () => {}
const dateTime = (value) => (value ? new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '')
const toDraft = (groups) => Object.fromEntries(groups.flatMap((g) => g.items || []).map((item) => [item.key, toText(item, item.value)]))
const isPublic = (item) => item.isPublic !== false

// Ô nhập theo đơn vị: giờ trong ngày → ô chọn giờ; tiền (Điểm) → dấu chấm ngăn hàng nghìn; còn lại ô số nhận cả dấu phẩy
function SettingInput({ item, id, text, onChange, disabled, invalid, describedBy }) {
  if (isToggle(item)) {
    const on = Number(text) === 1
    return <div className="ss-toggle-control">
      <button id={id} type="button" role="switch" aria-checked={on} aria-describedby={describedBy} className={`ss-switch${on ? ' on' : ''}`} disabled={disabled} onClick={() => onChange(item.key, on ? '0' : '1')}><span /></button>
      <span className={on ? 'enabled' : ''}>{on ? 'Bật' : 'Tắt'}</span>
    </div>
  }
  if (isHourOfDay(item)) {
    const hours = []
    for (let hour = Math.ceil(item.min); hour <= Math.floor(item.max); hour += 1) hours.push(hour)
    return <div className="ss-input-wrap ss-input-select">
      <select id={id} value={text} disabled={disabled} aria-invalid={invalid} aria-describedby={describedBy} onChange={(event) => onChange(item.key, event.target.value)}>
        {!hours.includes(Number(text)) && <option value={text}>{text}</option>}
        {hours.map((hour) => <option key={hour} value={String(hour)}>{formatHour(hour)}</option>)}
      </select>
    </div>
  }
  const change = (event) => {
    const raw = event.target.value
    if (isMoney(item)) {
      const digits = raw.replace(/\D/g, '')
      onChange(item.key, digits ? formatNumber(Number(digits)) : '')
    } else onChange(item.key, raw)
  }
  return <div className="ss-input-wrap">
    <input id={id} type="text" inputMode={item.isInteger ? 'numeric' : 'decimal'} autoComplete="off" value={text} disabled={disabled}
      aria-invalid={invalid} aria-describedby={describedBy} onChange={change} />
    {item.unit && <span>{item.unit}</span>}
  </div>
}

// Một quy tắc: tên + nhãn, ô nhập kèm đơn vị, mặc định và khoảng cho phép. Đang sửa thì viền vàng và hiện giá trị đang áp dụng.
function SettingRow({ item, text, onChange, disabled }) {
  const id = `ss-${item.key}`
  const error = fieldError(item, text)
  const value = parseInput(item, text)
  const editing = !error && value !== Number(item.value)
  const isDefault = !error && value === Number(item.defaultValue)
  const hint = error ? '' : durationHint(item, value)
  return <div className={`ss-rule${editing ? ' editing' : ''}${error ? ' has-error' : ''}`}>
    <div className="ss-rule-main">
      <label className="ss-rule-label" htmlFor={id}>{item.label}</label>
      <div className="ss-rule-tags">
        {!isPublic(item) && <span className="ss-tag internal" title="Chỉ Admin thấy, đổi không gửi thông báo"><Lock size={11} />Nội bộ</span>}
        {editing && <span className="ss-tag editing">Đang sửa</span>}
      </div>
      <small id={`${id}-help`} className="ss-rule-meta">
        Mặc định {formatValue(item, item.defaultValue)}{!isToggle(item) && <> · cho phép {formatValue(item, item.min)} đến {formatValue(item, item.max)}</>}
        {item.updatedAt && <> · sửa lần cuối {dateTime(item.updatedAt)}</>}
      </small>
      {editing && <small className="ss-rule-current">Đang áp dụng: {formatValue(item, item.value)}</small>}
      {error && <p className="ss-field-error" role="alert">{error}</p>}
    </div>
    <div className="ss-rule-control">
      <SettingInput item={item} id={id} text={text} onChange={onChange} disabled={disabled} invalid={Boolean(error)} describedBy={`${id}-help`} />
      {hint && <small className="ss-rule-hint">{hint}</small>}
    </div>
    <div className="ss-rule-reset">
      {!isDefault && <button type="button" className="ss-icon-button" disabled={disabled} title={`Khôi phục mặc định (${formatValue(item, item.defaultValue)})`}
        aria-label={`Khôi phục mặc định cho ${item.label}`} onClick={() => onChange(item.key, toText(item, item.defaultValue))}><RotateCcw size={14} /></button>}
    </div>
  </div>
}

// GET / PUT /api/v1/admin/system-settings: danh sách nhóm bên trái, tìm kiếm trên mọi nhóm, một nút Lưu gửi mọi key đã đổi.
export default function SystemSettings() {
  const navigate = useNavigate()
  const [groups, setGroups] = useState([])
  const [draft, setDraft] = useState({})
  const [activeGroup, setActiveGroup] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [settling, setSettling] = useState(false)

  const fetchSettings = () => getSystemSettings()
    .then((data) => { setGroups(data); setDraft(toDraft(data)); setLoadError('') })
    .catch((err) => setLoadError(err.message))
    .finally(() => setLoading(false))
  const load = () => {
    setLoading(true)
    return fetchSettings()
  }
  // Tải một lần khi mở trang
  useEffect(() => { fetchSettings() }, [])

  const items = useMemo(() => groups.flatMap((g) => g.items || []), [groups])
  const byKey = useMemo(() => new Map(items.map((item) => [item.key, item])), [items])
  const textOf = (item) => draft[item.key] ?? toText(item, item.value)
  const invalid = items.filter((item) => fieldError(item, textOf(item)))
  const changed = items.filter((item) => !fieldError(item, textOf(item)) && parseInput(item, textOf(item)) !== Number(item.value))
  const publicChanged = changed.filter(isPublic)
  const dirty = items.some((item) => textOf(item) !== toText(item, item.value))

  // Giá trị dùng cho khối xem trước: ô đang nhập nếu hợp lệ, không thì giá trị đang áp dụng
  const valueOf = (key) => {
    const item = byKey.get(key)
    if (!item) return NaN
    return fieldError(item, textOf(item)) ? Number(item.value) : parseInput(item, textOf(item))
  }
  const previews = PREVIEWS.filter((p) => groups.some((g) => g.group === p.group)).map((p) => ({ ...p, data: p.build(valueOf) }))
  const previewErrors = previews.filter((p) => p.data.error)
  // Các key nhóm Elo đang sửa (hợp lệ) gửi cho khối xem trước elo-preview
  const eloKeys = new Set((groups.find((g) => g.group === 'ELO')?.items || []).map((item) => item.key))
  const eloChanges = Object.fromEntries(changed.filter((item) => eloKeys.has(item.key)).map((item) => [item.key, parseInput(item, textOf(item))]))

  const current = groups.find((g) => g.group === activeGroup) || groups[0]
  const browsing = !query.trim() && filter === 'all'
  const visible = (item) => matchesQuery(item, query) && (
    filter === 'nondefault' ? Number(item.value) !== Number(item.defaultValue)
      : filter === 'editing' ? textOf(item) !== toText(item, item.value)
        : true)
  const results = browsing ? [] : groups.map((g) => ({ group: g, items: (g.items || []).filter(visible) })).filter((r) => r.items.length)

  const setValue = (key, value) => { setDraft((previous) => ({ ...previous, [key]: value })); setSaveError('') }
  const openGroup = (group) => { setActiveGroup(group); setQuery(''); setFilter('all') }

  // Rời trang khi chưa lưu: hỏi lại khi tải lại / đóng tab, và khi bấm link trong app
  // (app dùng BrowserRouter nên không có useBlocker; nút Back của trình duyệt chưa chặn được)
  useEffect(() => {
    if (!dirty) return undefined
    const beforeUnload = (event) => { event.preventDefault(); event.returnValue = '' }
    const onClick = async (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target.closest?.('a[href]')
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return
      const url = new URL(link.href, window.location.href)
      if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.search === window.location.search)) return
      event.preventDefault()
      event.stopPropagation()
      if (await confirmDialog('Các thay đổi chưa lưu sẽ bị bỏ. Rời trang?', { title: 'Rời trang', confirmLabel: 'Rời trang' })) navigate(url.pathname + url.search + url.hash)
    }
    window.addEventListener('beforeunload', beforeUnload)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('beforeunload', beforeUnload)
      document.removeEventListener('click', onClick, true)
    }
  }, [dirty, navigate])

  const canSave = changed.length > 0 && !invalid.length && !previewErrors.length && !saving

  const save = async () => {
    setSaving(true)
    setSaveError('')
    try {
      const { data, message } = await updateSystemSettings(Object.fromEntries(changed.map((item) => [item.key, parseInput(item, textOf(item))])))
      if (Array.isArray(data) && data.length) { setGroups(data); setDraft(toDraft(data)) } else await load()
      setConfirming(false)
      toast.success(message || 'Đã lưu cấu hình.')
      // Màn của chính Admin cũng dùng giá trị mới (master-data/rules)
      loadRules()
    } catch (err) {
      // 400 (các key không hợp nhau...): đóng hộp, giữ nguyên các ô đang sửa, hiện câu của BE trên thanh lưu
      setConfirming(false)
      setSaveError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const reload = async () => {
    if (dirty && !(await confirmDialog('Bỏ các thay đổi chưa lưu và tải lại cấu hình?', { title: 'Tải lại' }))) return
    setSaveError('')
    load()
  }

  const renderRows = (list) => <div className="ss-rules">{list.map((item) => <SettingRow key={item.key} item={item} text={textOf(item)} onChange={setValue} disabled={saving} />)}</div>
  const previewFor = (group, sectionId) => previews.filter((p) => p.group === group && p.section === sectionId)
    .map((p) => <SettingPreview key={p.id} id={p.id} data={p.data} />)

  const saveStatus = invalid.length ? `${invalid.length} ô chưa hợp lệ, sửa lại trước khi lưu.`
    : previewErrors.length ? previewErrors[0].data.error
      : changed.length ? `${changed.length} thay đổi chưa lưu${publicChanged.length ? ` · ${publicChanged.length} quy tắc công khai sẽ được thông báo tới mọi tài khoản` : ' · chỉ quy tắc nội bộ, không gửi thông báo'}.`
        : 'Không có thay đổi.'

  return <div className="ss-page">
    <header className="ss-page-heading admin-page-header">
      <div><div className="ss-title-row"><h1>Cài đặt hệ thống</h1></div><p>Quy tắc thời gian, tiền và điểm áp dụng cho toàn nền tảng. Giá trị mới áp dụng ngay cho mọi thao tác sau khi lưu.</p></div>
      <div className="ss-heading-actions"><button type="button" className="ss-button" onClick={reload} disabled={loading || saving}><RefreshCw size={14} className={loading ? 'ss-spinner' : ''} />Tải lại</button></div>
    </header>
    {loadError && <p className="ss-field-error" role="alert" style={{ marginBottom: 14 }}>Không tải được cấu hình: {loadError}</p>}
    {loading && !groups.length && <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}><LoaderCircle size={16} className="ss-spinner" />Đang tải cấu hình…</p>}
    {groups.length > 0 && <>
      <div className="ss-toolbar">
        <label className="ss-search">
          <Search size={15} aria-hidden="true" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Tìm trong ${items.length} quy tắc…`} aria-label="Tìm quy tắc" />
          {query && <button type="button" className="ss-icon-button" onClick={() => setQuery('')} aria-label="Xóa tìm kiếm"><X size={14} /></button>}
        </label>
        <div className="ss-filter" role="group" aria-label="Lọc quy tắc">
          {FILTERS.map((f) => {
            const count = f.id === 'editing' ? items.filter((item) => textOf(item) !== toText(item, item.value)).length
              : f.id === 'nondefault' ? items.filter((item) => Number(item.value) !== Number(item.defaultValue)).length : null
            return <button key={f.id} type="button" aria-pressed={filter === f.id} className={filter === f.id ? 'active' : ''} onClick={() => setFilter(f.id)}>
              {f.label}{count != null && <span>{count}</span>}
            </button>
          })}
        </div>
      </div>

      <div className="ss-layout">
        <nav className="ss-groups" aria-label="Nhóm cấu hình">
          {groups.map((g) => {
            const list = g.items || []
            const count = list.filter((item) => changed.includes(item)).length
            const bad = list.some((item) => invalid.includes(item)) || previews.some((p) => p.group === g.group && p.data.error)
            const active = browsing && current?.group === g.group
            return <button key={g.group} type="button" aria-current={active ? 'true' : undefined} className={active ? 'active' : ''} onClick={() => openGroup(g.group)}>
              <span>{g.groupLabel || g.group}</span>
              <small className={bad ? 'bad' : count ? 'changed' : ''}>{bad ? 'Có lỗi' : count ? `${count} đang sửa` : list.length}</small>
            </button>
          })}
        </nav>
        <label className="ss-groups-select">Nhóm cấu hình
          <select value={browsing ? current?.group : ''} onChange={(event) => openGroup(event.target.value)}>
            {!browsing && <option value="">Đang xem kết quả tìm / lọc</option>}
            {groups.map((g) => <option key={g.group} value={g.group}>{g.groupLabel || g.group}</option>)}
          </select>
        </label>

        <div className="ss-panel">
          {browsing && current && <section className="ss-section" aria-labelledby="ss-heading-group">
            <header><div><h2 id="ss-heading-group">{current.groupLabel || current.group}</h2><p>{(current.items || []).length} quy tắc</p></div></header>
            <div className="ss-section-body">
              {GROUP_NOTES[current.group] && <p className="ss-info-note"><Info size={14} />{GROUP_NOTES[current.group]}</p>}
              {sectionsOf(current).map((section) => <div key={section.id} className="ss-subsection">
                {section.title && <h3>{section.title}</h3>}
                {previewFor(current.group, section.id)}
                {current.group === 'ELO' && section.id === 'ranks' && <EloPreview values={eloChanges} />}
                {renderRows(section.items)}
              </div>)}
            </div>
          </section>}
          {!browsing && (results.length ? results.map(({ group, items: list }) => <section key={group.group} className="ss-section">
            <header><div><h2>{group.groupLabel || group.group}</h2><p>{list.length} quy tắc khớp</p></div>
              <button type="button" className="ss-button" onClick={() => openGroup(group.group)}>Mở nhóm</button></header>
            <div className="ss-section-body">{renderRows(list)}</div>
          </section>) : <p className="ss-empty">Không có quy tắc nào khớp.</p>)}
        </div>
      </div>

      <div className="ss-save-bar" role="status">
        <div>
          {saveError && <p className="ss-save-error" role="alert"><TriangleAlert size={14} />{saveError}</p>}
          <span>{saveStatus}</span>
        </div>
        <div>
          {dirty && <button type="button" className="ss-button ss-discard" disabled={saving} onClick={() => { setDraft(toDraft(groups)); setSaveError('') }}>Bỏ thay đổi</button>}
          <button type="button" className="ss-button primary" disabled={!canSave} onClick={() => setConfirming(true)}><Save size={14} />Lưu</button>
        </div>
      </div>
    </>}

    <div className="ss-settings-form" style={{ marginTop: 20 }}>
      <section className="ss-section ss-danger-section" aria-labelledby="ss-heading-danger"><header><div><h2 id="ss-heading-danger"><span className="ss-section-icon"><TriangleAlert size={18} /></span>Thao tác nhạy cảm</h2><p>Các thao tác ảnh hưởng đến dòng tiền, cần xác nhận trước khi chạy.</p></div></header>
        <div className="ss-section-body"><div className="ss-danger-action"><div><h3>Chạy đối soát thủ công</h3><p>Giải ngân các khoản tiền đặt sân / giải đấu đã đến hạn cho chủ sân.</p><small>Hệ thống thường tự chạy định kỳ; chỉ chạy thủ công khi cần đối soát ngay.</small></div><button type="button" className="ss-button" onClick={() => setSettling(true)}><PlayCircle size={14} />Chạy đối soát</button></div></div></section>
    </div>
    {confirming && <SaveConfirmDialog changed={changed} textOf={textOf} saving={saving} onConfirm={save} onClose={() => setConfirming(false)} />}
    {settling && <SettlementDialog onClose={() => setSettling(false)} />}
  </div>
}

// Hộp xác nhận: bảng quy tắc với giá trị đang áp dụng, giá trị mới và ai được báo
function SaveConfirmDialog({ changed, textOf, saving, onConfirm, onClose }) {
  const notify = changed.some(isPublic)
  return <DemoDialog title={`Lưu ${changed.length} thay đổi`} onClose={saving ? noop : onClose}>
    <div className="ss-dialog-content">
      <table className="ss-confirm-table">
        <thead><tr><th scope="col">Quy tắc</th><th scope="col">Đang áp dụng</th><th scope="col">Giá trị mới</th><th scope="col">Báo cho</th></tr></thead>
        <tbody>{changed.map((item) => <tr key={item.key}>
          <td>{item.label}</td>
          <td>{formatValue(item, item.value)}</td>
          <td><strong>{formatValue(item, parseInput(item, textOf(item)))}</strong></td>
          <td>{isPublic(item) ? 'Mọi tài khoản' : <span className="ss-tag internal"><Lock size={11} />Nội bộ, không báo</span>}</td>
        </tr>)}</tbody>
      </table>
      {notify && <p className="ss-modal-warning"><TriangleAlert size={16} />Mọi tài khoản đang hoạt động sẽ nhận 1 thông báo liệt kê các quy tắc công khai vừa đổi (số cũ và số mới). Giá trị mới áp dụng ngay cho mọi thao tác sau đó.</p>}
      {!notify && <p className="ss-modal-note"><Info size={14} />Chỉ đổi quy tắc nội bộ: không gửi thông báo. Giá trị mới áp dụng ngay cho mọi thao tác sau đó.</p>}
      <footer>
        <button type="button" className="users-button" onClick={onClose} disabled={saving}>Hủy</button>
        <button type="button" className="users-button primary" onClick={onConfirm} disabled={saving}>{saving ? <><LoaderCircle size={13} className="ss-spinner" />Đang lưu…</> : notify ? 'Lưu và gửi thông báo' : 'Lưu'}</button>
      </footer>
    </div>
  </DemoDialog>
}

// POST /api/v1/admin/wallets/settlements/run.
function SettlementDialog({ onClose }) {
  const [state, setState] = useState({ running: false, result: null, error: '' })
  const run = async () => {
    setState({ running: true, result: null, error: '' })
    try {
      const result = await runSettlements()
      setState({ running: false, result: result ?? {}, error: '' })
      toast.success('Đã chạy đối soát.')
    } catch (err) {
      setState({ running: false, result: null, error: err.message })
    }
  }
  const summary = state.result && typeof state.result === 'object' ? Object.entries(state.result).filter(([, value]) => typeof value !== 'object') : []
  return <DemoDialog title="Chạy đối soát thủ công" onClose={state.running ? noop : onClose}>
    {state.result ? <>
      <p>Đối soát đã hoàn tất.</p>
      {summary.length > 0 && <dl className="ss-history">{summary.map(([key, value]) => <div key={key} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}><dt>{key}</dt><dd>{typeof value === 'number' ? value.toLocaleString('vi-VN') : String(value)}</dd></div>)}</dl>}
      <footer><button className="users-button primary" onClick={onClose}>Đóng</button></footer>
    </> : <>
      <p>Hệ thống sẽ giải ngân ngay các khoản đã đến hạn cho chủ sân. Thao tác này không thể hoàn tác.</p>
      {state.error && <p className="users-form-error" role="alert">{state.error}</p>}
      <footer><button className="users-button" onClick={onClose} disabled={state.running}>Hủy</button><button className="users-button users-danger" onClick={run} disabled={state.running}>{state.running ? <><RefreshCw size={13} className="ss-spinner" />Đang chạy…</> : 'Xác nhận chạy đối soát'}</button></footer>
    </>}
  </DemoDialog>
}
