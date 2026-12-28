// Vận hành giải ở cấp giải (BE TournamentOpsController, docs BE: FE_LUONG_GIAI_DAU_MOI_DOT_2_5.md):
// sức chứa sân, xung đột lịch, điều phối sân (Auto-Run), hạt giống / bốc thăm, sự cố, cơ sở phụ, thẻ thành tích, báo cáo.
// Dùng chung cho BTC chủ sân, BTC người chơi và Admin. Trả nguyên data của BE; lỗi 400 / 409 có message tiếng Việt.
import { get, path, postWithMessage, put, putWithMessage } from './owner/request.js'

const tour = id => `/api/v1/tournaments/${path(id)}`

// ---------- Sức chứa sân ----------
// format: KNOCKOUT | ROUND_ROBIN | GROUP_KNOCKOUT (BE trả lại dạng Knockout / GroupKnockout: đưa qua normalizeFormat)
// Không cần đăng nhập. Trả matchCount, requiredMinutes, heldMinutes, enough, missingMinutes, message, alternatives[]
export const estimateCapacity = ({ competitors, matchMinutes, heldMinutes, format } = {}) =>
  get('/api/v1/tournaments/capacity-estimate', { competitors, matchMinutes, heldMinutes, format })
// BTC. matchMinutes bắt buộc nếu giải chưa có thời lượng trận
export const getTournamentCapacity = (id, { matchMinutes, competitors, format } = {}) =>
  get(`${tour(id)}/capacity`, { matchMinutes, competitors, format })

// ---------- Lịch ----------
// [{ type, severity: ERROR | WARNING, matchId, roundName, relatedMatchId, message }]
export const getScheduleConflicts = id => get(`${tour(id)}/schedule-conflicts`)

// ---------- Điều phối sân ----------
// mode: AUTO | SUGGEST | MANUAL | OFF. Trả { data: { mode, matchMinutes }, message } (message nói rõ chế độ vừa bật)
export const setAutoRun = (id, { mode, matchMinutes } = {}) =>
  putWithMessage(`${tour(id)}/auto-run`, { mode, ...(matchMinutes ? { matchMinutes: Number(matchMinutes) } : {}) })
// courts[], queue[], plannedFinish, predictedFinish, delayMinutes, unplacedMatches, serverTime
export const getAutoRunBoard = id => get(`${tour(id)}/auto-run`)

// ---------- Hạt giống, bốc thăm ----------
// canEdit, defaultSeeding, maxSeeds, competitors[]
export const getSeeds = id => get(`${tour(id)}/seeds`)
// participantIds theo thứ tự, phần tử đầu là hạt giống 1; mảng rỗng = bỏ xếp tay
export const setSeeds = (id, participantIds = []) => put(`${tour(id)}/seeds`, { participantIds })
// Biên bản bốc thăm (công khai): drawn, commitment, secret (null trước khi bốc), result
export const getDraw = id => get(`${tour(id)}/draw`)

// ---------- Sự cố ----------
export const getIncidents = (id, { includeResolved = false } = {}) =>
  get(`${tour(id)}/incidents`, includeResolved ? { includeResolved: true } : undefined)
// close / shift trả { data: { moved[], unplaced }, message }
export const closeTournamentCourt = (id, courtId) => postWithMessage(`${tour(id)}/courts/${path(courtId)}/close`)
export const reopenTournamentCourt = (id, courtId) => postWithMessage(`${tour(id)}/courts/${path(courtId)}/reopen`)
// resumeAt (ISO) bỏ trống = chờ trận đang đá xong
export const shiftTournamentCourt = (id, courtId, resumeAt) =>
  postWithMessage(`${tour(id)}/courts/${path(courtId)}/shift`, resumeAt ? { resumeAt } : {})

// ---------- Cơ sở phụ ----------
// Khách chỉ thấy cơ sở đã đồng ý; BTC thấy hết, kèm giá và ghi chú
export const getTournamentFacilities = id => get(`${tour(id)}/facilities`)
// BTC (không gồm Admin). 201 "Đã thêm..." = cơ sở của chính BTC, đồng ý ngay; 409 = có ca vừa bị đặt
export const requestTournamentFacility = (id, { facilityId, courtSlotIds = [], note } = {}) =>
  postWithMessage(`${tour(id)}/facilities`, { facilityId, courtSlotIds, ...(note ? { note } : {}) })
export const withdrawFacilityRequest = requestId =>
  postWithMessage(`/api/v1/tournaments/facility-requests/${path(requestId)}/withdraw`)
// Chủ sân: yêu cầu gửi tới cơ sở của mình. status: PENDING | APPROVED | REJECTED | WITHDRAWN | EXPIRED
export const getFacilityRequests = status => get('/api/v1/tournaments/facility-requests', { status })
// Từ chối phải có note
export const respondFacilityRequest = (requestId, { approve, note } = {}) =>
  postWithMessage(`/api/v1/tournaments/facility-requests/${path(requestId)}/respond`, { approve: !!approve, ...(note ? { note } : {}) })

// ---------- Sau giải ----------
// Thẻ thành tích (công khai với giải công khai)
export const getAthleteCard = (id, userId) => get(`${tour(id)}/athletes/${path(userId)}/card`)
// Báo cáo vận hành: BTC, Admin, chủ sân (chỉ phần cơ sở của mình)
export const getOperationsReport = id => get(`${tour(id)}/report`)
