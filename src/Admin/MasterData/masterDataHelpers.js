// Nhãn và hàm thuần cho trang Danh mục dùng chung (docs 33). Dữ liệu thật lấy qua src/api/admin/masterDataApi.js.

export const MAX_NAME = 100
export const MAX_RULES = 5000
export const MAX_ICON_CODE = 50

// Cách tính điểm BE nhận (SportCategoryRequest.ScoringRule). BE chưa có API trả danh sách này nên liệt kê theo DTO.
export const SCORING_RULES = {
  AUTO: 'Tự nhận theo tên môn',
  BADMINTON: 'Cầu lông',
  TENNIS: 'Tennis',
  PICKLEBALL: 'Pickleball',
  TABLE_TENNIS: 'Bóng bàn',
  FOOTBALL: 'Bóng đá',
  BASKETBALL: 'Bóng rổ',
  VOLLEYBALL: 'Bóng chuyền',
  GENERIC_SETS: 'Luật chung: bên thắng nhiều ván hoặc hiệp hơn',
  GENERIC_TOTAL: 'Luật chung: bên có tổng điểm cao hơn',
}

// Loại môn (SportCategoryRequest.SportType): quyết định giải thi đấu kiểu gì. AUTO = BE suy theo cách tính điểm.
export const SPORT_TYPES = {
  AUTO: 'Tự suy theo cách tính điểm',
  TEAM: 'Đồng đội',
  RACKET: 'Môn vợt',
  INDIVIDUAL: 'Cá nhân hoặc đội',
}
export const SPORT_TYPE_HINTS = {
  TEAM: 'Giải chỉ theo đội. Số người ra sân mỗi đội lấy theo các thể thức đang bật của môn.',
  RACKET: 'Giải đơn, đôi cố định hoặc đôi bốc thăm. Đội luôn 2 người.',
  INDIVIDUAL: 'Giải cá nhân hoặc theo đội, không quy định số người theo thể thức.',
}
// Loại môn BE tự suy khi Loại môn để AUTO mà Admin đã chọn cách tính điểm (SportTypes.Effective)
const RULE_SPORT_TYPE = {
  BADMINTON: 'RACKET', TENNIS: 'RACKET', PICKLEBALL: 'RACKET', TABLE_TENNIS: 'RACKET',
  FOOTBALL: 'TEAM', BASKETBALL: 'TEAM', VOLLEYBALL: 'TEAM',
  GENERIC_SETS: 'INDIVIDUAL', GENERIC_TOTAL: 'INDIVIDUAL',
}

// Loại môn sẽ áp dụng theo các ô đang chọn; null = chưa biết (cả hai ô tự nhận và tên môn mới / đã đổi)
export function effectiveSportType(values, item = null) {
  if (values.sportType && values.sportType !== 'AUTO') return values.sportType
  if (values.scoringRule && values.scoringRule !== 'AUTO') return RULE_SPORT_TYPE[values.scoringRule] || null
  // Cả hai ô tự nhận và giữ tên cũ: dùng loại BE đã suy cho môn đang lưu
  if (item && item.name === values.name.trim() && item.scoringRuleAuto) return item.sportType || null
  return null
}

// Lỗi BE thuộc một ô cụ thể của form môn, để hiện ngay dưới ô đó
export const isScoringRuleError = message => /cách tính điểm|luật tính điểm/i.test(message || '')
export const isRacketFormatError = message => /Môn vợt chỉ thi đấu đơn hoặc đôi/i.test(message || '')
// Thời lượng ca mặc định: bội số 30 phút, từ 30 đến 120 (CourtSlotMerger của BE).
export const SLOT_MINUTES = [30, 60, 90, 120]
export const TEAM_SIZE_MAX = 50

export const kinds = {
  sports: { label: 'Môn thể thao', noun: 'môn thể thao', blank: { name: '', description: '', scoringRule: 'AUTO', sportType: 'AUTO', defaultSlotMinutes: '120', maxTeamSize: '' } },
  amenities: { label: 'Tiện ích', noun: 'tiện ích', blank: { name: '', iconCode: '' } },
}

// Mã icon BE đang dùng cho tiện ích (gợi ý khi nhập, không bắt buộc chọn trong danh sách này).
export const iconCodes = {
  parking: 'Bãi gửi xe',
  equipment: 'Cho thuê dụng cụ',
  canteen: 'Căng tin',
  air_conditioner: 'Máy lạnh',
  water: 'Nước uống',
  shower: 'Phòng tắm',
  wifi: 'Wifi',
  light: 'Đèn chiếu sáng',
}

export const formatNumber = value => new Intl.NumberFormat('vi-VN').format(Number(value) || 0)
export const normalize = value => String(value ?? '').toLocaleLowerCase('vi').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')

// Số nơi đang dùng: sân con + giải đấu (môn) hoặc số cơ sở (tiện ích).
export const usageCount = (kind, item) => (kind === 'sports' ? item.courtCount + item.tournamentCount : item.facilityCount)

export function filterMasterData(items, { search = '', showDeleted = false } = {}) {
  const query = normalize(search.trim())
  return items
    .filter(item => showDeleted || !item.isDeleted)
    .filter(item => !query || normalize(`${item.name} ${item.description || ''} ${item.iconCode || ''}`).includes(query))
    .sort((a, b) => Number(a.isDeleted) - Number(b.isDeleted) || a.name.localeCompare(b.name, 'vi'))
}

export function masterDataStats(kind, items) {
  const active = items.filter(item => !item.isDeleted)
  return { active: active.length, inUse: active.filter(item => usageCount(kind, item) > 0).length, deleted: items.length - active.length }
}

// Kiểm tra trước khi gửi, theo ràng buộc của SportCategoryRequest / AmenityRequest. Trả '' nếu hợp lệ.
export function validateMasterData(kind, values, items = [], editingId = null) {
  const name = values.name.trim()
  if (!name) return `Vui lòng nhập tên ${kinds[kind].noun}.`
  if (name.length > MAX_NAME) return `Tên tối đa ${MAX_NAME} ký tự.`
  // BE trả 409 nếu trùng tên (kể cả mục đã xóa vẫn chặn khi khôi phục), báo sớm cho mục đang hoạt động.
  if (items.some(item => !item.isDeleted && item.id !== editingId && normalize(item.name) === normalize(name))) return `${kinds[kind].label} “${name}” đã tồn tại.`
  if (kind === 'sports' && values.description.trim().length > MAX_RULES) return `Mô tả luật tối đa ${formatNumber(MAX_RULES)} ký tự.`
  if (kind === 'sports') {
    const raw = String(values.maxTeamSize ?? '').trim()
    const max = Number(raw)
    if (raw && effectiveSportType(values) !== 'RACKET' && (!Number.isInteger(max) || max < 1 || max > TEAM_SIZE_MAX)) return `Số người tối đa mỗi đội phải từ 1 đến ${TEAM_SIZE_MAX}.`
  }
  if (kind === 'amenities' && values.iconCode.trim().length > MAX_ICON_CODE) return `Mã icon tối đa ${MAX_ICON_CODE} ký tự.`
  return ''
}

// Môn còn sân con đang dùng thì BE chặn xóa; giải đấu chỉ chặn khi chưa kết thúc nên để BE quyết định.
export function deleteBlockReason(kind, item) {
  if (kind === 'sports' && item.courtCount > 0) return `Đang có ${formatNumber(item.courtCount)} sân con dùng môn này, không thể xóa.`
  return ''
}
