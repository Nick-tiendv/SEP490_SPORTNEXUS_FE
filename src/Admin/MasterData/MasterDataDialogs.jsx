import { useState } from 'react'
import { AirVent, Dumbbell, GlassWater, Lightbulb, ShowerHead, Sparkles, SquareParking, UtensilsCrossed, Wifi } from 'lucide-react'
import { DemoDialog } from '../Users/UserDialogs.jsx'
import { createMasterData, deleteMasterData, updateMasterData } from '../../api/admin/masterDataApi.js'
import { MAX_ICON_CODE, MAX_NAME, MAX_RULES, SCORING_RULES, SLOT_MINUTES, SPORT_TYPES, SPORT_TYPE_HINTS, TEAM_SIZE_MAX, deleteBlockReason, effectiveSportType, formatNumber, iconCodes, isRacketFormatError, isScoringRuleError, kinds, usageCount, validateMasterData } from './masterDataHelpers.js'

const noop = () => {}
const ICONS = { parking: SquareParking, equipment: Dumbbell, canteen: UtensilsCrossed, air_conditioner: AirVent, water: GlassWater, shower: ShowerHead, wifi: Wifi, light: Lightbulb }

export function AmenityIcon({ code, size = 16 }) {
  const Icon = ICONS[code] || Sparkles
  return <Icon size={size} aria-hidden="true" />
}

// Chạy thao tác API trong hộp thoại: quản lý trạng thái đang gửi và lỗi.
function useSubmit(onDone) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const run = async task => {
    setSubmitting(true); setError('')
    try { const { message } = await task(); onDone(message) } catch (err) { setError(err.message); setSubmitting(false) }
  }
  return { submitting, error, setError, run }
}

// Thêm / sửa: POST hoặc PUT /api/v1/admin/master-data/{sports|amenities}.
// onOpenFormats(item): đóng form và mở phần Thể thức của môn (khi BE chặn đổi sang môn vợt vì còn thể thức trên 2 người).
export function MasterDataForm({ kind, item, items, onClose, onDone, onOpenFormats }) {
  const { noun, blank } = kinds[kind]
  const [values, setValues] = useState(() => (item ? {
    name: item.name, description: item.description || '', iconCode: item.iconCode || '',
    scoringRule: item.scoringRuleAuto ? 'AUTO' : item.scoringRule, sportType: item.sportTypeAuto ? 'AUTO' : item.sportType,
    defaultSlotMinutes: String(item.defaultSlotMinutes || 120), maxTeamSize: item.maxTeamSize ?? '',
  } : { ...blank }))
  const { submitting, error, setError, run } = useSubmit(onDone)
  const change = event => { setValues(current => ({ ...current, [event.target.name]: event.target.value })); setError('') }
  const sportType = kind === 'sports' ? effectiveSportType(values, item) : null
  const racket = sportType === 'RACKET'
  const submit = event => {
    event.preventDefault()
    const issue = validateMasterData(kind, values, items, item?.id)
    if (issue) { setError(issue); return }
    const payload = { ...values, racket }
    run(() => (item ? updateMasterData(kind, item.id, payload) : createMasterData(kind, payload)))
  }
  // Lỗi BE về cách tính điểm hiện dưới ô đó; lỗi đổi sang môn vợt kèm nút mở phần Thể thức
  const ruleError = kind === 'sports' && isScoringRuleError(error) ? error : ''
  const formatError = kind === 'sports' && isRacketFormatError(error) ? error : ''
  const autoTypeLabel = values.sportType === 'AUTO' && sportType ? ` Đang áp dụng: ${SPORT_TYPES[sportType]}.` : ''
  return <DemoDialog title={`${item ? 'Sửa' : 'Thêm'} ${noun}`} onClose={submitting ? noop : onClose}><form onSubmit={submit} className="users-form" noValidate>
    <label>Tên {noun}<input name="name" value={values.name} onChange={change} maxLength={MAX_NAME} required autoComplete="off" /></label>
    {kind === 'sports'
      ? <>
        <label>Cách tính điểm
          <select name="scoringRule" value={values.scoringRule} onChange={change} aria-invalid={Boolean(ruleError)}>
            {Object.entries(SCORING_RULES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          {ruleError
            ? <small className="users-form-error" role="alert">{ruleError}</small>
            : <small className="md-hint">
              {values.scoringRule === 'AUTO'
                ? `Hệ thống tự nhận theo tên môn (cầu lông, bóng đá…). Tên môn lạ thì phải chọn cách tính điểm.${item?.scoringRuleAuto && item.name === values.name.trim() ? ` Đang áp dụng: ${SCORING_RULES[item.scoringRule] || item.scoringRule}.` : ''}`
                : 'Quyết định cách nhập tỉ số và cách xác định bên thắng.'}
              {item && item.tournamentCount > 0 ? ' Môn còn giải đang diễn ra thì không đổi được cách tính điểm.' : ''}
            </small>}
        </label>
        <label>Loại môn
          <select name="sportType" value={values.sportType} onChange={change}>
            {Object.entries(SPORT_TYPES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <small className="md-hint">{sportType ? SPORT_TYPE_HINTS[sportType] : 'Hệ thống suy loại môn từ cách tính điểm.'}{autoTypeLabel}</small>
        </label>
        <label>Thời lượng 1 ca mặc định
          <select name="defaultSlotMinutes" value={values.defaultSlotMinutes} onChange={change}>
            {[...new Set([...SLOT_MINUTES, Number(values.defaultSlotMinutes)])].filter(Boolean).sort((a, b) => a - b).map(minutes => <option key={minutes} value={minutes}>{minutes} phút</option>)}
          </select>
          <small className="md-hint">Dùng khi chủ sân sinh ca cho sân của môn này, chủ sân đổi được cho từng sân. Ca đã sinh giữ nguyên.</small>
        </label>
        {!racket && <label>Số người tối đa mỗi đội (không bắt buộc)<input name="maxTeamSize" type="number" min={1} max={TEAM_SIZE_MAX} value={values.maxTeamSize} onChange={change} />
          <small className="md-hint">Tính cả dự bị, áp dụng khi tạo đội, mời thành viên và đăng ký giải. Bỏ trống là không giới hạn.{sportType === 'TEAM' ? ' Số người ra sân mỗi đội khai ở phần Thể thức của môn.' : ''}</small>
        </label>}
        <label>Mô tả luật chơi (không bắt buộc)<textarea name="description" rows={5} value={values.description} onChange={change} maxLength={MAX_RULES} /><small className="md-hint">{formatNumber(values.description.length)} / {formatNumber(MAX_RULES)} ký tự</small></label>
      </>
      : <label>Mã icon (không bắt buộc)
        <span className="md-icon-input"><span className="md-icon-preview"><AmenityIcon code={values.iconCode.trim()} size={18} /></span><input name="iconCode" list="md-icon-codes" value={values.iconCode} onChange={change} maxLength={MAX_ICON_CODE} placeholder="VD: wifi, parking, shower" autoComplete="off" /></span>
        <datalist id="md-icon-codes">{Object.entries(iconCodes).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</datalist>
        <small className="md-hint">Ứng dụng dùng mã này để hiển thị icon. Mã ngoài danh sách gợi ý sẽ hiện icon mặc định.</small>
      </label>}
    {item && usageCount(kind, item) > 0 && <p className="md-hint">Đổi tên sẽ áp dụng cho {kind === 'sports' ? `${formatNumber(item.courtCount)} sân con và ${formatNumber(item.tournamentCount)} giải đấu` : `${formatNumber(item.facilityCount)} cơ sở`} đang dùng.</p>}
    {error && !ruleError && <p className="users-form-error" role="alert">{error}
      {formatError && item && onOpenFormats && <> <button type="button" className="users-button" onClick={() => onOpenFormats(item)}>Mở phần Thể thức</button></>}
    </p>}
    <footer><button type="button" className="users-button" onClick={onClose} disabled={submitting}>Hủy</button><button className="users-button primary" type="submit" disabled={submitting}>{submitting ? 'Đang lưu…' : item ? 'Lưu thay đổi' : `Thêm ${noun}`}</button></footer>
  </form></DemoDialog>
}

// Xóa mềm: DELETE /api/v1/admin/master-data/{sports|amenities}/{id}.
export function DeleteMasterDataDialog({ kind, item, onClose, onDone }) {
  const { noun } = kinds[kind]
  const { submitting, error, run } = useSubmit(onDone)
  const blocked = deleteBlockReason(kind, item)
  return <DemoDialog title={`Xóa ${noun}`} onClose={submitting ? noop : onClose}><div className="users-form">
    <p>Xóa {noun} “<strong>{item.name}</strong>”? Mục bị xóa sẽ ẩn khỏi ứng dụng và có thể khôi phục lại sau.</p>
    {blocked ? <p className="users-form-error">{blocked} Hãy chuyển các sân con sang môn khác trước.</p>
      : kind === 'amenities' && item.facilityCount > 0 ? <p className="md-hint">Tiện ích sẽ bị gỡ khỏi {formatNumber(item.facilityCount)} cơ sở đang gắn. Khôi phục lại cũng không tự gắn lại vào các cơ sở này.</p>
        : kind === 'sports' && item.tournamentCount > 0 ? <p className="md-hint">Môn này có {formatNumber(item.tournamentCount)} giải đấu. Nếu còn giải chưa kết thúc, hệ thống sẽ không cho xóa.</p> : null}
    {error && <p className="users-form-error" role="alert">{error}</p>}
    <footer><button type="button" className="users-button" onClick={onClose} disabled={submitting}>Hủy</button><button type="button" className="users-button primary md-danger" onClick={() => run(() => deleteMasterData(kind, item.id))} disabled={submitting || Boolean(blocked)}>{submitting ? 'Đang xóa…' : 'Xóa'}</button></footer>
  </div></DemoDialog>
}
