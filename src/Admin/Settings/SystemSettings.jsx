import { useEffect, useMemo, useState } from 'react'
import { LoaderCircle, RefreshCw, RotateCcw, Save, SlidersHorizontal, TriangleAlert, PlayCircle } from 'lucide-react'
import { toast } from 'sonner'
import { confirmDialog } from '../../components/common/confirm.js'
import { DemoDialog } from '../Users/UserDialogs.jsx'
import { runSettlements } from '../../api/admin/walletApi.js'
import { getSystemSettings, updateSystemSettings } from '../../api/admin/systemSettingApi.js'
import '../Users/users.css'
import './settings.css'

const noop = () => {}
const dateTime = value => (value ? new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '')
const num = value => Number(value).toLocaleString('vi-VN', { maximumFractionDigits: 2 })
const withUnit = (value, unit) => `${num(value)}${unit ? ` ${unit}` : ''}`
const toDraft = groups => Object.fromEntries(groups.flatMap(g => g.items || []).map(item => [item.key, String(item.value ?? '')]))

// Lỗi của một ô theo min / max / isInteger của BE (null = hợp lệ)
function fieldError(item, text) {
  if (String(text).trim() === '') return 'Vui lòng nhập giá trị.'
  const value = Number(text)
  if (!Number.isFinite(value)) return 'Giá trị không hợp lệ.'
  if (item.isInteger && !Number.isInteger(value)) return 'Chỉ nhập số nguyên.'
  if (value < item.min || value > item.max) return `Giá trị phải từ ${num(item.min)} đến ${withUnit(item.max, item.unit)}.`
  return null
}

// Một ô cấu hình: label, ô số + unit, "Mặc định: …" + nút khôi phục, "Sửa lần cuối"
function SettingField({ item, text, onChange, disabled }) {
  const id = `ss-${item.key}`
  const error = fieldError(item, text)
  const changed = !error && Number(text) !== Number(item.value)
  const isDefault = Number(text) === Number(item.defaultValue)
  return <div className="ss-field">
    <label className="ss-field-label" htmlFor={id}>{item.label}{changed && <span className="ss-status unsaved" style={{ marginLeft: 8, padding: '1px 6px', fontSize: 13 }}>Đã sửa</span>}</label>
    <div className="ss-input-wrap">
      <input id={id} type="number" inputMode={item.isInteger ? 'numeric' : 'decimal'} min={item.min} max={item.max} step={item.isInteger ? 1 : 'any'}
        value={text} disabled={disabled} aria-invalid={Boolean(error)} aria-describedby={`${id}-help`}
        onKeyDown={event => { if (item.isInteger && (event.key === '.' || event.key === ',')) event.preventDefault() }}
        onChange={event => onChange(item.key, event.target.value)} />
      {item.unit && <span>{item.unit}</span>}
    </div>
    <small id={`${id}-help`} style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <span>Mặc định: {withUnit(item.defaultValue, item.unit)} · từ {num(item.min)} đến {withUnit(item.max, item.unit)}</span>
      {!isDefault && <button type="button" className="ss-button" style={{ padding: '2px 8px', fontSize: 13 }} disabled={disabled} onClick={() => onChange(item.key, String(item.defaultValue))}><RotateCcw size={12} />Khôi phục mặc định</button>}
    </small>
    {item.updatedAt && <small>Sửa lần cuối: {dateTime(item.updatedAt)}</small>}
    {error && <p className="ss-field-error" role="alert">{error}</p>}
  </div>
}

// GET / PUT /api/v1/admin/system-settings: mỗi nhóm là một tab; một nút "Lưu" gửi mọi key đã đổi trong một lần.
export default function SystemSettings() {
  const [groups, setGroups] = useState([])
  const [draft, setDraft] = useState({})
  const [activeGroup, setActiveGroup] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [settling, setSettling] = useState(false)

  const fetchSettings = () => getSystemSettings()
    .then(data => { setGroups(data); setDraft(toDraft(data)); setLoadError('') })
    .catch(err => setLoadError(err.message))
    .finally(() => setLoading(false))
  const load = () => {
    setLoading(true)
    return fetchSettings()
  }
  // Tải một lần khi mở trang
  useEffect(() => { fetchSettings() }, [])

  const items = useMemo(() => groups.flatMap(g => g.items || []), [groups])
  const changed = items.filter(item => draft[item.key] !== undefined && !fieldError(item, draft[item.key]) && Number(draft[item.key]) !== Number(item.value))
  const invalid = items.filter(item => draft[item.key] !== undefined && fieldError(item, draft[item.key]))
  const current = groups.find(g => g.group === activeGroup) || groups[0]

  const setValue = (key, value) => { setDraft(previous => ({ ...previous, [key]: value })); setSaveError('') }

  const save = async () => {
    if (!changed.length || invalid.length || saving) return
    const list = changed.map(item => `${item.label}: ${withUnit(item.value, item.unit)} → ${withUnit(draft[item.key], item.unit)}`).join('; ')
    if (!(await confirmDialog(`Lưu ${changed.length} thay đổi? ${list}. Giá trị mới áp dụng ngay cho mọi thao tác sau đó.`, { title: 'Lưu cấu hình hệ thống', confirmLabel: 'Lưu', danger: false }))) return
    setSaving(true)
    setSaveError('')
    try {
      const { data, message } = await updateSystemSettings(Object.fromEntries(changed.map(item => [item.key, Number(draft[item.key])])))
      if (Array.isArray(data) && data.length) { setGroups(data); setDraft(toDraft(data)) } else await load()
      toast.success(message || 'Đã lưu cấu hình.')
    } catch (err) {
      // 400 (các key không hợp nhau...): giữ nguyên dữ liệu đang nhập, hiện message của BE
      setSaveError(err.message)
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return <div className="ss-page">
    <header className="ss-page-heading admin-page-header"><div><div className="ss-title-row"><h1>Cài đặt hệ thống</h1></div><p>Quy tắc thời gian và tiền áp dụng cho toàn nền tảng. Giá trị mới áp dụng ngay cho mọi thao tác sau khi lưu.</p></div>
      <div className="ss-heading-actions"><button type="button" className="ss-button" onClick={async () => { if (changed.length && !(await confirmDialog('Bỏ các thay đổi chưa lưu và tải lại cấu hình?', { title: 'Tải lại' }))) return; setSaveError(''); load() }} disabled={loading || saving}><RefreshCw size={14} className={loading ? 'ss-spinner' : ''} />Tải lại</button></div></header>
    {loadError && <p className="ss-field-error" role="alert" style={{ marginBottom: 14 }}>Không tải được cấu hình: {loadError}</p>}
    {loading && !groups.length && <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}><LoaderCircle size={16} className="ss-spinner" />Đang tải cấu hình…</p>}
    {groups.length > 0 && <>
      <nav className="ss-navigation" role="tablist" aria-label="Nhóm cấu hình">
        {groups.map(g => {
          const count = (g.items || []).filter(item => changed.includes(item)).length
          const bad = (g.items || []).some(item => invalid.includes(item))
          return <button key={g.group} type="button" role="tab" aria-selected={current?.group === g.group} className={current?.group === g.group ? 'active' : ''} onClick={() => setActiveGroup(g.group)}>
            <span>{g.groupLabel || g.group}<small>{bad ? 'Có ô chưa hợp lệ' : count ? `${count} thay đổi` : `${(g.items || []).length} cấu hình`}</small></span>
          </button>
        })}
      </nav>
      {current && <section className="ss-section" aria-labelledby="ss-heading-group">
        <header><div><h2 id="ss-heading-group"><span className="ss-section-icon"><SlidersHorizontal size={18} /></span>{current.groupLabel || current.group}</h2></div></header>
        <div className="ss-section-body"><div className="ss-fields">
          {(current.items || []).map(item => <SettingField key={item.key} item={item} text={draft[item.key] ?? ''} onChange={setValue} disabled={saving} />)}
        </div></div>
      </section>}
      {saveError && <p className="ss-field-error" role="alert" style={{ marginTop: 14 }}>{saveError}</p>}
      <div className="ss-save-bar">
        <div>{invalid.length ? `${invalid.length} ô chưa hợp lệ, sửa lại trước khi lưu.` : changed.length ? `${changed.length} thay đổi chưa lưu.` : 'Không có thay đổi.'}</div>
        <div><button type="button" className="ss-button primary" disabled={!changed.length || invalid.length > 0 || saving} onClick={save}>{saving ? <LoaderCircle size={14} className="ss-spinner" /> : <Save size={14} />}Lưu</button></div>
      </div>
    </>}
    <div className="ss-settings-form" style={{ marginTop: 20 }}>
      <section className="ss-section ss-danger-section" aria-labelledby="ss-heading-danger"><header><div><h2 id="ss-heading-danger"><span className="ss-section-icon"><TriangleAlert size={18} /></span>Thao tác nhạy cảm</h2><p>Các thao tác ảnh hưởng đến dòng tiền, cần xác nhận trước khi chạy.</p></div></header>
        <div className="ss-section-body"><div className="ss-danger-action"><div><h3>Chạy đối soát thủ công</h3><p>Giải ngân các khoản tiền đặt sân / giải đấu đã đến hạn cho chủ sân.</p><small>Hệ thống thường tự chạy định kỳ; chỉ chạy thủ công khi cần đối soát ngay.</small></div><button type="button" className="ss-button" onClick={() => setSettling(true)}><PlayCircle size={14} />Chạy đối soát</button></div></div></section>
    </div>
    {settling && <SettlementDialog onClose={() => setSettling(false)} />}
  </div>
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
