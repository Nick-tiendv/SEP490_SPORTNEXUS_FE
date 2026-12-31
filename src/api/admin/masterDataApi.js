import apiClient from '../apiClient.js'
import { toList, unwrap } from './dashboardApi.js'

const path = value => encodeURIComponent(value)
const count = value => (Number.isFinite(Number(value)) ? Number(value) : 0)

// Danh mục dùng chung (docs 33): môn thể thao và tiện ích. Xóa là xóa mềm, có thể khôi phục.
const RESOURCES = {
  sports: {
    url: '/api/v1/admin/master-data/sports',
    // AdminSportCategoryResponse
    // scoringMode: SETS | TOTAL_SCORE; formats: mọi thể thức của môn, kể cả đang ẩn (isActive false) và đang lỗi (configError)
    // scoringRule / sportType: luật và loại môn đang áp dụng; scoringRuleAuto / sportTypeAuto true = Admin chưa chọn, BE tự nhận
    map: raw => ({ id: String(raw?.id ?? ''), name: raw?.name || '', description: raw?.rulesDescription || '', isDeleted: Boolean(raw?.isDeleted), courtCount: count(raw?.courtCount), tournamentCount: count(raw?.tournamentCount), scoringMode: String(raw?.scoringMode || 'SETS').toUpperCase(), formats: Array.isArray(raw?.formats) ? raw.formats : [],
      scoringRule: String(raw?.scoringRule || 'GENERIC_SETS').toUpperCase(), scoringRuleAuto: raw?.scoringRuleAuto !== false,
      sportType: String(raw?.sportType || '').toUpperCase(), sportTypeAuto: raw?.sportTypeAuto !== false, defaultSlotMinutes: count(raw?.defaultSlotMinutes) || 120, minTeamSize: raw?.minTeamSize ?? null, maxTeamSize: raw?.maxTeamSize ?? null }),
    // SportCategoryRequest: name (≤ 100), rulesDescription (≤ 5000), scoringRule / sportType (AUTO = BE tự nhận), defaultSlotMinutes,
    // maxTeamSize (1-50, 0 = bỏ giới hạn, null = giữ nguyên). Không gửi minTeamSize (null = BE giữ nguyên): số người ra sân khai ở thể thức.
    // racket = môn vợt: không gửi maxTeamSize vì đội luôn 2 người
    body: ({ name, description, scoringRule, sportType, defaultSlotMinutes, maxTeamSize, racket }) => ({
      name: name.trim(), rulesDescription: description.trim() || null, scoringRule: scoringRule || 'AUTO', sportType: sportType || 'AUTO',
      defaultSlotMinutes: Number(defaultSlotMinutes) || null,
      maxTeamSize: racket ? null : String(maxTeamSize ?? '').trim() ? Number(maxTeamSize) : 0,
    }),
  },
  amenities: {
    url: '/api/v1/admin/master-data/amenities',
    // AdminAmenityResponse
    map: raw => ({ id: String(raw?.id ?? ''), name: raw?.name || '', iconCode: raw?.iconCode || '', isDeleted: Boolean(raw?.isDeleted), facilityCount: count(raw?.facilityCount) }),
    // AmenityRequest: name (≤ 100), iconCode (≤ 50)
    body: ({ name, iconCode }) => ({ name: name.trim(), iconCode: iconCode.trim() || null }),
  },
}

// Trả kèm message của BE để hiện nguyên văn ("Đã xóa tiện ích và gỡ khỏi N cơ sở"...).
const withMessage = (response, map) => ({ data: map ? map(unwrap(response)) : unwrap(response), message: response?.message || '' })

export async function listMasterData(kind, { includeDeleted = false } = {}) {
  const { url, map } = RESOURCES[kind]
  return toList(unwrap((await apiClient.get(url, { params: includeDeleted ? { includeDeleted: true } : {} })).data)).items.map(map)
}
export async function createMasterData(kind, values) {
  const { url, map, body } = RESOURCES[kind]
  return withMessage((await apiClient.post(url, body(values))).data, map)
}
export async function updateMasterData(kind, id, values) {
  const { url, map, body } = RESOURCES[kind]
  return withMessage((await apiClient.put(`${url}/${path(id)}`, body(values))).data, map)
}
export async function deleteMasterData(kind, id) {
  return withMessage((await apiClient.delete(`${RESOURCES[kind].url}/${path(id)}`)).data)
}
export async function restoreMasterData(kind, id) {
  const { url, map } = RESOURCES[kind]
  return withMessage((await apiClient.patch(`${url}/${path(id)}/restore`)).data, map)
}
// Gộp các ca trống sắp tới ngắn hơn thời lượng chuẩn của môn (POST /api/v1/admin/master-data/court-slots/merge-to-sport-length).
export async function mergeCourtSlotsToSportLength() {
  return withMessage((await apiClient.post('/api/v1/admin/master-data/court-slots/merge-to-sport-length')).data)
}

// ---------- Thể thức thi đấu của môn: /api/v1/admin/master-data/sports/{sportId}/formats ----------
// Body SportFormatRequest (PUT phải gửi đủ mọi trường). Giải đã tạo giữ luật lúc tạo.
const formatsUrl = sportId => `/api/v1/admin/master-data/sports/${path(sportId)}/formats`
export async function createSportFormat(sportId, body) {
  return withMessage((await apiClient.post(formatsUrl(sportId), body)).data)
}
export async function updateSportFormat(sportId, formatId, body) {
  return withMessage((await apiClient.put(`${formatsUrl(sportId)}/${path(formatId)}`, body)).data)
}
// Xóa mềm; không xóa được thể thức mặc định khi môn còn thể thức khác
export async function deleteSportFormat(sportId, formatId) {
  return withMessage((await apiClient.delete(`${formatsUrl(sportId)}/${path(formatId)}`)).data)
}
