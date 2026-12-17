import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { confirmDialog } from '../../components/common/confirm.js'
import { DemoDialog } from '../Users/UserDialogs.jsx'
import { createSportFormat, deleteSportFormat, updateSportFormat } from '../../api/admin/masterDataApi.js'

const noop = () => {}
const SAVED_NOTE = 'Giải đã tạo vẫn giữ luật lúc tạo.'

// Ô số trong form: chuỗi rỗng = null (để trống)
const toText = value => (value === null || value === undefined ? '' : String(value))
const toNum = text => (String(text).trim() === '' ? null : Number(text))

// Giá trị form từ thể thức (SportFormatResponse) hoặc mặc định khi thêm mới
function toValues(f, sport) {
  const sets = sport.scoringMode === 'SETS'
  return {
    name: f?.name || '',
    description: f?.description || '',
    isDefault: f ? Boolean(f.isDefault) : sport.formats.length === 0,
    isActive: f ? f.isActive !== false : true,
    displayOrder: toText(f?.displayOrder ?? sport.formats.length),
    playersPerSide: toText(f?.playersPerSide),
    // Môn tính theo ván
    setsToWin: toText(f?.setsToWin ?? (sets ? 2 : null)),
    pointsToWin: toText(f?.pointsToWin ?? (sets ? 21 : null)),
    decidingSetPoints: toText(f?.decidingSetPoints),
    winByTwo: f ? Boolean(f.winByTwo) : true,
    pointCap: toText(f?.pointCap),
    // Môn tính tổng điểm
    regularPeriods: toText(f?.regularPeriods ?? (sets ? null : 2)),
    extraTimePeriods: toText(f?.extraTimePeriods ?? 0),
    extraTimeMinutes: toText(f?.extraTimeMinutes),
    penaltyShootout: f ? Boolean(f.penaltyShootout) : !sets,
    allowDrawInGroupStage: Boolean(f?.allowDrawInGroupStage),
    maxPointsPerPeriod: toText(f?.maxPointsPerPeriod ?? (sets ? null : 30)),
    winPoints: toText(f?.winPoints ?? (sets ? 1 : 3)),
    drawPoints: toText(f?.drawPoints ?? (sets ? 0 : 1)),
    // Thời gian
    periodMinutes: toText(f?.periodMinutes),
    breakBetweenPeriodsMinutes: toText(f?.breakBetweenPeriodsMinutes ?? 0),
    maxStoppageMinutes: toText(f?.maxStoppageMinutes ?? 0),
    // Điểm danh (trống = theo cấu hình chung)
    minPlayersPresent: toText(f?.minPlayersPresent),
    checkInOpenBeforeMinutes: toText(f?.checkInOpenBeforeMinutes),
    noShowWaitMinutes: toText(f?.noShowWaitMinutes),
  }
}

// SportFormatRequest đủ mọi trường (PUT phải gửi đủ). Trường của nhóm không dùng BE bỏ qua.
const toBody = v => ({
  name: v.name.trim(),
  description: v.description.trim() || null,
  isDefault: v.isDefault,
  isActive: v.isActive,
  displayOrder: toNum(v.displayOrder) ?? 0,
  playersPerSide: toNum(v.playersPerSide),
  setsToWin: toNum(v.setsToWin),
  pointsToWin: toNum(v.pointsToWin),
  decidingSetPoints: toNum(v.decidingSetPoints),
  winByTwo: v.winByTwo,
  pointCap: toNum(v.pointCap),
  regularPeriods: toNum(v.regularPeriods),
  extraTimePeriods: toNum(v.extraTimePeriods) ?? 0,
  extraTimeMinutes: toNum(v.extraTimeMinutes),
  penaltyShootout: v.penaltyShootout,
  allowDrawInGroupStage: v.allowDrawInGroupStage,
  maxPointsPerPeriod: toNum(v.maxPointsPerPeriod),
  winPoints: toNum(v.winPoints) ?? 1,
  drawPoints: toNum(v.drawPoints) ?? 0,
  periodMinutes: toNum(v.periodMinutes),
  breakBetweenPeriodsMinutes: toNum(v.breakBetweenPeriodsMinutes) ?? 0,
  maxStoppageMinutes: toNum(v.maxStoppageMinutes) ?? 0,
  minPlayersPresent: toNum(v.minPlayersPresent),
  checkInOpenBeforeMinutes: toNum(v.checkInOpenBeforeMinutes),
  noShowWaitMinutes: toNum(v.noShowWaitMinutes),
})

function NumberInput({ label, name, values, onChange, min, max, placeholder, hint }) {
  return <label>{label}
    <input type="number" inputMode="numeric" step={1} min={min} max={max} name={name} value={values[name]} placeholder={placeholder}
      onKeyDown={event => { if (event.key === '.' || event.key === ',') event.preventDefault() }} onChange={onChange} />
    {hint && <small className="md-hint">{hint}</small>}
  </label>
}

function Check({ label, name, values, onChange, disabled, hint }) {
  return <label className="md-toggle" style={{ alignItems: 'flex-start' }}>
    <input type="checkbox" name={name} checked={values[name]} disabled={disabled} onChange={onChange} />
    <span>{label}{hint && <small className="md-hint" style={{ display: 'block' }}>{hint}</small>}</span>
  </label>
}

const fieldset = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, border: '1px solid var(--sn-gray-200, #e2e8f0)', borderRadius: 8, padding: 12, margin: 0 }

// Thêm / sửa thể thức: chỉ hiện nhóm trường đúng scoringMode của môn (SETS: ván, TOTAL_SCORE: hiệp)
function SportFormatForm({ sport, format, onClose, onDone }) {
  const sets = sport.scoringMode === 'SETS'
  const [values, setValues] = useState(() => toValues(format, sport))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  // Đang là mặc định thì không bỏ tick được (muốn đổi thì tick "Mặc định" ở thể thức khác)
  const lockedDefault = Boolean(format?.isDefault)
  const change = event => {
    const { name, type, checked, value } = event.target
    setValues(current => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
    setError('')
  }
  const submit = async event => {
    event.preventDefault()
    if (!values.name.trim()) { setError('Vui lòng nhập tên thể thức.'); return }
    setSubmitting(true)
    setError('')
    try {
      const body = toBody(values)
      const { message } = format ? await updateSportFormat(sport.id, format.id, body) : await createSportFormat(sport.id, body)
      onDone(`${message || 'Đã lưu thể thức.'} ${SAVED_NOTE}`)
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }
  const p = { values, onChange: change }
  return <DemoDialog title={`${format ? 'Sửa' : 'Thêm'} thể thức · ${sport.name}`} onClose={submitting ? noop : onClose}>
    <form onSubmit={submit} className="users-form" noValidate style={{ maxHeight: '70vh', overflowY: 'auto' }}>
      <label>Tên thể thức<input name="name" value={values.name} onChange={change} maxLength={100} required autoComplete="off" /></label>
      <label>Mô tả (không bắt buộc)<textarea name="description" rows={3} value={values.description} onChange={change} maxLength={1000} /></label>
      <div style={fieldset}>
        <Check label="Mặc định" name="isDefault" disabled={lockedDefault} hint={lockedDefault ? 'Muốn đổi mặc định, tick "Mặc định" ở thể thức khác.' : 'Chọn sẵn khi tạo giải; thể thức mặc định cũ tự bỏ.'} {...p} />
        <Check label="Đang dùng" name="isActive" hint="Bỏ tick để ẩn với Ban tổ chức." {...p} />
        <NumberInput label="Thứ tự" name="displayOrder" min={0} {...p} />
        <NumberInput label="Số người mỗi bên" name="playersPerSide" min={1} max={15} placeholder="Để trống = không quy định" {...p} />
      </div>

      {sets ? <fieldset style={fieldset}><legend className="md-hint">Tính theo ván</legend>
        <NumberInput label="Số ván cần thắng" name="setsToWin" min={1} max={4} hint="1 = 1 ván, 2 = thắng 2 trong 3, 3 = thắng 3 trong 5" {...p} />
        <NumberInput label="Điểm mỗi ván" name="pointsToWin" min={1} max={99} {...p} />
        <NumberInput label="Điểm ván quyết định" name="decidingSetPoints" min={1} max={99} placeholder="Trống = như các ván khác" {...p} />
        <NumberInput label="Điểm trần" name="pointCap" min={1} max={99} placeholder="Trống = không trần" hint="Chỉ dùng khi thắng cách 2" {...p} />
        <Check label="Thắng cách 2 điểm" name="winByTwo" {...p} />
        <NumberInput label="Phút ước tính mỗi ván" name="periodMinutes" min={1} max={240} hint="Dùng ước tính thời lượng trận khi xếp lịch" {...p} />
        <NumberInput label="Nghỉ giữa ván (phút)" name="breakBetweenPeriodsMinutes" min={0} max={120} {...p} />
      </fieldset> : <fieldset style={fieldset}><legend className="md-hint">Tính tổng điểm theo hiệp</legend>
        <NumberInput label="Số hiệp chính" name="regularPeriods" min={1} max={8} {...p} />
        <NumberInput label="Phút mỗi hiệp" name="periodMinutes" min={1} max={240} {...p} />
        <NumberInput label="Nghỉ giữa hiệp (phút)" name="breakBetweenPeriodsMinutes" min={0} max={120} {...p} />
        <NumberInput label="Bù giờ tối đa mỗi hiệp (phút)" name="maxStoppageMinutes" min={0} max={30} {...p} />
        <NumberInput label="Số hiệp phụ" name="extraTimePeriods" min={0} max={8} hint="0 = không đá hiệp phụ" {...p} />
        <NumberInput label="Phút mỗi hiệp phụ" name="extraTimeMinutes" min={1} max={60} placeholder="Trống khi không có hiệp phụ" {...p} />
        <Check label="Luân lưu khi vẫn hòa" name="penaltyShootout" {...p} />
        <Check label="Vòng bảng được hòa" name="allowDrawInGroupStage" {...p} />
        <NumberInput label="Điểm / bàn tối đa mỗi hiệp" name="maxPointsPerPeriod" min={1} max={999} {...p} />
        <NumberInput label="Điểm xếp hạng khi thắng" name="winPoints" min={1} max={10} {...p} />
        <NumberInput label="Điểm xếp hạng khi hòa" name="drawPoints" min={0} max={9} {...p} />
      </fieldset>}

      <fieldset style={fieldset}><legend className="md-hint">Điểm danh trận · Để trống = theo cấu hình chung</legend>
        <NumberInput label="Số người tối thiểu có mặt" name="minPlayersPresent" min={1} max={15} {...p} />
        <NumberInput label="Mở điểm danh trước trận (phút)" name="checkInOpenBeforeMinutes" min={0} max={1440} {...p} />
        <NumberInput label="Chờ bao lâu thì xử thua (phút)" name="noShowWaitMinutes" min={1} max={1440} {...p} />
      </fieldset>

      {error && <p className="users-form-error" role="alert">{error}</p>}
      <footer><button type="button" className="users-button" onClick={onClose} disabled={submitting}>Hủy</button><button className="users-button primary" type="submit" disabled={submitting}>{submitting ? 'Đang lưu…' : format ? 'Lưu thay đổi' : 'Thêm thể thức'}</button></footer>
    </form>
  </DemoDialog>
}

// Danh sách thể thức của một môn (mở ra dưới dòng môn ở bảng Danh mục)
export default function SportFormatsPanel({ sport, onChanged }) {
  const [editing, setEditing] = useState(null) // { format } | { format: null } khi thêm
  const [deletingId, setDeletingId] = useState(null)

  const done = message => { setEditing(null); toast.success(message); onChanged() }
  const remove = async f => {
    if (!(await confirmDialog(`Xóa thể thức "${f.name}"? ${SAVED_NOTE}`, { title: 'Xóa thể thức', confirmLabel: 'Xóa' }))) return
    setDeletingId(f.id)
    try {
      const { message } = await deleteSportFormat(sport.id, f.id)
      toast.success(message || 'Đã xóa thể thức.')
      onChanged()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  return <div style={{ display: 'grid', gap: 10, padding: '4px 0' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <strong>Thể thức thi đấu · {sport.name}</strong>
      <span className="md-hint">{sport.scoringMode === 'SETS' ? 'Tính theo ván' : 'Tính tổng điểm theo hiệp'}</span>
      <span style={{ flex: 1 }} />
      <button type="button" className="users-button primary" onClick={() => setEditing({ format: null })}><Plus size={13} />Thêm thể thức</button>
    </div>
    {sport.formats.length === 0 && <p className="md-hint" style={{ margin: 0 }}>Môn chưa có thể thức. Giải dùng luật tính điểm mặc định của môn.</p>}
    {sport.formats.map(f => <div key={f.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap', padding: 10, borderRadius: 8, border: `1px solid ${f.configError ? 'var(--sn-danger-border, #fecaca)' : 'var(--sn-gray-200, #e2e8f0)'}`, background: f.isActive === false ? 'var(--sn-gray-50, #f8fafc)' : '#fff' }}>
      <div style={{ flex: 1, minWidth: 240, display: 'grid', gap: 4 }}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <strong>{f.name}</strong>
          {f.isDefault && <span className="admin-badge admin-badge--success">Mặc định</span>}
          {f.isActive === false && <span className="admin-badge admin-badge--neutral">Đang ẩn</span>}
          {f.configError && <span className="admin-badge admin-badge--danger">Cần sửa</span>}
        </div>
        {f.summary && <span style={{ fontSize: 13 }}>{f.summary}</span>}
        <span className="md-hint">
          {f.playersPerSide ? `${f.playersPerSide} người mỗi bên` : 'Không quy định số người'}
          {f.estimatedMatchMinutes ? ` · Thời lượng trận ≈ ${f.estimatedMatchMinutes} phút` : ''}
        </span>
        {f.configError && <span className="users-form-error" style={{ margin: 0 }}>{f.configError}</span>}
      </div>
      <div className="md-actions">
        <button type="button" className="users-button" onClick={() => setEditing({ format: f })} aria-label={`Sửa ${f.name}`}><Pencil size={13} />Sửa</button>
        <button type="button" className="users-button md-danger-outline" disabled={f.isDefault || deletingId === f.id} title={f.isDefault ? 'Không xóa được thể thức mặc định' : undefined} onClick={() => remove(f)} aria-label={`Xóa ${f.name}`}><Trash2 size={13} />{deletingId === f.id ? 'Đang xóa…' : 'Xóa'}</button>
      </div>
    </div>)}
    {editing && <SportFormatForm sport={sport} format={editing.format} onClose={() => setEditing(null)} onDone={done} />}
  </div>
}
