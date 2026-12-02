import apiClient, { normalizeApiError } from '../apiClient.js'
import { get, getList, post, put } from '../owner/request.js'
import { toTournament } from '../admin/tournamentApi.js'

const TOURNAMENTS_ENDPOINT = '/api/v1/tournaments'

/**
 * Lấy vé QR tham gia giải đấu (Bước 1)
 * GET /api/v1/tournaments/{id}/qr-ticket
 * @param {string|number} tournamentId - ID giải đấu
 * @returns {Promise<Object>}
 */
export async function getTournamentQrTicket(tournamentId) {
  if (!tournamentId) throw new Error('tournamentId không được để trống')
  try {
    const response = await apiClient.get(`${TOURNAMENTS_ENDPOINT}/${tournamentId}/qr-ticket`)
    const body = response.data
    return body?.data || body?.result || body
  } catch (error) {
    console.warn(`[tournamentApi] Lỗi khi lấy vé QR giải đấu ${tournamentId}:`, error)
    throw normalizeApiError(error)
  }
}

/**
 * Check-in giải đấu (Bước 2)
 * POST /api/v1/tournaments/{id}/check-in
 * @param {string|number} tournamentId - ID giải đấu
 * @param {Object} [payload] - Dữ liệu kèm theo (facilityId, teamId, participantId, ...)
 * @returns {Promise<Object>}
 */
export async function checkInTournament(tournamentId, payload = {}) {
  if (!tournamentId) throw new Error('tournamentId không được để trống')
  try {
    const response = await apiClient.post(`${TOURNAMENTS_ENDPOINT}/${tournamentId}/check-in`, payload)
    const body = response.data
    return body?.data || body?.result || body
  } catch (error) {
    console.warn(`[tournamentApi] Lỗi khi check-in giải đấu ${tournamentId}:`, error)
    throw normalizeApiError(error)
  }
}

// POST /tournaments/{id}/check-in/preview: kiểm tra mã trước khi điểm danh (không ghi gì).
// Body như check-in: { qrCode } hoặc { participantId, matchId }. 200: { canCheckIn, reason, fullName, avatarUrl, teamName, matchId, roundName, startTime, courtName }
export const previewTournamentCheckIn = (tournamentId, payload) => post(`${TOURNAMENTS_ENDPOINT}/${encodeURIComponent(tournamentId)}/check-in/preview`, payload)

// ---------- Danh sách & đăng ký giải (phía Player) ----------
// GET /api/v1/tournaments/search: Keyword, Status, RegistrationOpen, Page, PageSize
export async function searchTournaments({ keyword, registrationOpen, page = 1, pageSize = 20 } = {}) {
  const { items, total } = await getList(`${TOURNAMENTS_ENDPOINT}/search`, { Keyword: keyword, RegistrationOpen: registrationOpen, Page: page, PageSize: pageSize })
  return { items: items.map(toTournament), total }
}
// GET /api/v1/tournaments/{id}: chi tiết giải (giải 1 tầng). BE cũ trả MẢNG gồm giải mẹ kèm children.
export const getTournament = async id => {
  const data = await get(`${TOURNAMENTS_ENDPOINT}/${encodeURIComponent(id)}`)
  const list = Array.isArray(data) ? data : [data]
  return toTournament(list.find(item => !item?.parentTournamentId) || list[0] || {})
}
// GET /api/v1/tournaments/my-registrations: các giải tôi đã đăng ký
export async function getMyRegistrations() {
  const { items } = await getList(`${TOURNAMENTS_ENDPOINT}/my-registrations`)
  // MyTournamentRegistrationResponse: tournamentId, tournamentName, paymentStatus, tournamentStatus, qrCode.
  // parentTournamentId / Name chỉ còn ở BE cũ (giải 2 tầng): mở chi tiết bằng id giải mẹ.
  return items.map(raw => ({
    ...toTournament(raw),
    id: String(raw.tournamentId),
    parentId: String(raw.parentTournamentId || raw.tournamentId),
    name: raw.parentTournamentName ? `${raw.parentTournamentName} — ${raw.tournamentName}` : raw.tournamentName,
    status: raw.tournamentStatus || '',
    registrationStatus: raw.tournamentStatus || '',
    paymentStatus: raw.paymentStatus || '',
    teamId: raw.teamId ? String(raw.teamId) : '',
    teamName: raw.teamName || '',
    qrCode: raw.qrCode || '',
    isCheckedIn: raw.isCheckedIn === true,
  }))
}
// POST /api/v1/tournaments/{id}/join?teamId= (teamId chỉ cần với nội dung thi đấu theo đội).
// sportId chỉ dùng phía FE: bị 403 do chưa có Elo môn này thì mở đúng khảo sát môn đó.
export const joinTournament = (id, teamId, sportId) =>
  post(`${TOURNAMENTS_ENDPOINT}/${encodeURIComponent(id)}/join${teamId ? `?teamId=${encodeURIComponent(teamId)}` : ''}`, undefined, sportId ? { gateSportId: sportId } : undefined)
// POST /api/v1/tournaments/{id}/cancel: hủy đăng ký của tôi
export const cancelTournamentRegistration = id => post(`${TOURNAMENTS_ENDPOINT}/${encodeURIComponent(id)}/cancel`)
// GET /api/v1/tournaments?facilityId&categoryId&status: danh sách giải công khai
export async function getTournaments({ facilityId, categoryId, status } = {}) {
  const { items } = await getList(TOURNAMENTS_ENDPOINT, { facilityId, categoryId, status })
  return items.map(toTournament)
}
// GET /api/v1/facilities/{facilityId}/tournaments: giải tổ chức tại một cơ sở
export const getFacilityTournaments = async facilityId =>
  (await getList(`/api/v1/facilities/${encodeURIComponent(facilityId)}/tournaments`)).items.map(toTournament)

// GET /api/v1/tournaments/my-matches?from&to: lịch thi đấu của tôi
// MyMatchResponse: matchId, tournamentName, roundName, status, startTime, endTime, courtName, facilityName, mySideName, opponentName, winnerName
export const getMyMatches = async ({ from, to } = {}) => (await getList(`${TOURNAMENTS_ENDPOINT}/my-matches`, { from, to })).items

// GET /api/v1/tournaments/{id}/court-schedule: các khung giờ sân đã giữ và các trận đã xếp sân
export const getCourtSchedule = id => get(`${TOURNAMENTS_ENDPOINT}/${encodeURIComponent(id)}/court-schedule`)

// GET /api/v1/tournaments/{id}/participants (công khai, id là bảng đấu): VĐV / đội đã đăng ký
// TournamentParticipantResponse: participantId, fullName, avatarUrl, teamName, isCheckedIn, teamMembers[]
export const getTournamentParticipants = async id => (await getList(`${TOURNAMENTS_ENDPOINT}/${encodeURIComponent(id)}/participants`)).items

// GET /api/v1/tournaments/{id}/bracket (công khai): danh sách trận { id, matchIndex, roundName, status, startTime, courtName, p1, p2, winner, scores[] }
// Gom theo vòng đấu, giữ thứ tự BE trả về.
export async function getTournamentBracket(id) {
  const data = await get(`${TOURNAMENTS_ENDPOINT}/${encodeURIComponent(id)}/bracket`)
  const matches = Array.isArray(data) ? data : data?.items || data?.matches || []
  const rounds = []
  for (const m of [...matches].sort((a, b) => (a.matchIndex ?? 0) - (b.matchIndex ?? 0))) {
    const name = m.roundName || 'Vòng đấu'
    let round = rounds.find(r => r.name === name)
    if (!round) rounds.push(round = { name, matches: [] })
    round.matches.push(m)
  }
  return rounds
}

// GET /api/v1/tournaments/{id}/standings (công khai, id là bảng đấu): [{ group, rows[{ rank, participantId, name, played, won, drawn, lost, points, diff, scored }] }]
export const getTournamentStandings = async id => {
  const data = await get(`${TOURNAMENTS_ENDPOINT}/${encodeURIComponent(id)}/standings`)
  return Array.isArray(data) ? data : data ? [data] : []
}

// GET /api/v1/matches/{matchId}: BE trả MẢNG MatchDetailResponse (lấy phần tử đầu)
export async function getMatch(matchId) {
  const data = await get(`/api/v1/matches/${encodeURIComponent(matchId)}`)
  return Array.isArray(data) ? data[0] || null : data
}

// Lời mời giải nội bộ tôi nhận được. status: PENDING | ACCEPTED | DECLINED | CANCELLED (trống = tất cả)
export const getMyTournamentInvitations = async (status) => (await getList(`${TOURNAMENTS_ENDPOINT}/my-invitations`, status ? { status } : undefined)).items
// Chấp nhận = đăng ký thật (kiểm tra khảo sát / Elo / số người, giữ lệ phí trong ví); từ chối thì báo Ban tổ chức
export const respondTournamentInvitation = (invitationId, accept) =>
  post(`${TOURNAMENTS_ENDPOINT}/invitations/${encodeURIComponent(invitationId)}/respond`, { accept: Boolean(accept) })

// ---------- Nhân sự giải (trọng tài / người nhập điểm có tài khoản) ----------
// GET /tournaments/my-staff-matches: trận chưa xong của các giải tôi là nhân sự. StaffMatchResponse: matchId, tournamentId,
// tournamentName, staffRole, isAssignedOfficial, roundName, status,
// participant1Name, participant2Name, startTime, endTime, courtName, facilityName. Gồm trận chưa đá và trận đã xong
// trong 72 giờ (BE xác nhận 23/11). Hết giải thì danh sách rỗng.
export const getMyStaffMatches = async () => (await getList(`${TOURNAMENTS_ENDPOINT}/my-staff-matches`)).items
// PUT /matches/{id}/score: BTC, nhân sự có tài khoản hoặc Admin. Body: { sets, winnerId, tiebreakP1, tiebreakP2, resultType }
export const updateMatchScore = (matchId, payload) => put(`/api/v1/matches/${encodeURIComponent(matchId)}/score`, payload)

export default {
  getTournamentQrTicket,
  checkInTournament,
}

// Hồ sơ giải theo ô (góp ý 27/11): GET /api/v1/tournaments/document-templates (không cần đăng nhập).
// Mỗi ô: { type (RULES | STAFF_LIST | PLAN | CONTRACT), label, description, required, requiredNote,
//          templateUrl (tương đối), templateFileName, accept (".pdf"), maxSizeMb }.
export const getTournamentDocumentTemplates = async () => {
  const data = await get('/api/v1/tournaments/document-templates')
  return Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : []
}
// Link tải file mẫu: ghép templateUrl tương đối với địa chỉ API
export const templateDownloadUrl = (templateUrl) =>
  !templateUrl || /^https?:\/\//i.test(templateUrl) ? templateUrl || '' : `${apiClient.defaults.baseURL}${templateUrl}`
