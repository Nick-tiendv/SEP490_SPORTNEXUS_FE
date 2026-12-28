import { toBracket } from '../admin/tournamentApi.js'
import { del, get, getList, patch, path, post, postWithMessage, put } from './request.js'

const url = id => `/api/v1/tournaments/${path(id)}`

// ---------- Giải đấu ----------
// scope = 'facility': giải người khác tổ chức tại cơ sở của tôi (chủ sân xem và giữ sân); mặc định: giải tôi tổ chức.
// Mỗi giải có organizerId, organizerName, isOrganizer, purpose (INTERNAL = giải nội bộ), tier.
export const getMyTournaments = async (scope) => (await getList('/api/v1/tournaments/my-tournaments', scope ? { scope } : undefined)).items
export const getFacilityTournaments = async facilityId => (await getList(`/api/v1/facilities/${path(facilityId)}/tournaments`)).items
export const getTournament = id => get(url(id))
// CreateTournamentRequest: facilityId, categoryId, name, startDate, endDate, registrationDeadline, rules, rulesFileUrl (PDF),
// defaultBracketFormat (KNOCKOUT | ROUND_ROBIN | GROUP_KNOCKOUT), requestedSchedule[{ date, session, courtIds }]
// (BE gom mọi ca của các sân trong ngày / buổi và giữ ngay khi gửi; 409 kèm data.conflicts nếu có ca vừa bị đặt mất),
// tier (AMATEUR | SEMI_PRO | PRO), purpose (EXCHANGE | COMMERCIAL | DEVELOPMENT | INTERNAL), minRating, maxRating, minRatedMatches,
// categoryType (0 đơn | 1 đội | 2 đôi bốc thăm), maxParticipants, minParticipants, entryFee, prizes, minTeamSize, maxTeamSize (giải 1 tầng, BE 24/11).
// Response: { tournamentId, approvalStatus }.
// Giải thưởng chỉ để hiển thị (BTC trao ngoài hệ thống), không giữ quỹ trong ví. Owner hoặc Player tạo; mọi giải chờ Admin duyệt (nhóm chốt 23/11).
export const createTournament = payload => post('/api/v1/tournaments', payload)
// Cửa sổ chọn sân khi tạo giải: sân con cùng môn đang hoạt động của cơ sở trong ngày (yyyy-MM-dd) / buổi.
// Mỗi sân: { courtId, courtName, available, reason, totalSlots, freeSlots, slots[{ slotId, startTime, endTime, available, reason }] }
export const getCourtAvailability = async ({ facilityId, categoryId, date, session }) => {
  const data = await get('/api/v1/tournaments/court-availability', { facilityId, categoryId, date, session })
  return Array.isArray(data) ? data : []
}
// UpdateTournamentInfoRequest: name, startDate, endDate, registrationDeadline, imageUrl, rules (null = giữ nguyên). Mọi API giải đấu dùng id giải.
// entryFee: chỉ sửa khi giải còn mở và chưa có ai đăng ký.
export const updateTournamentInfo = (id, payload) => put(url(id), payload)
export const deleteTournament = id => del(url(id))
export const cancelTournament = (id, reason) => patch(`${url(id)}/cancel-tournament`, { reason })

// ---------- Người / đội tham gia ----------
export const getParticipants = async id => (await getList(`${url(id)}/participants`)).items
// AddTournamentParticipantRequest: userId, phone, teamId. Không còn thêm thẳng: BE gửi lời mời (chỉ giải nội bộ).
export const addParticipant = (id, payload) => post(`${url(id)}/participants`, payload)

// ---------- Lời mời giải nội bộ (purpose = INTERNAL) ----------
// Mời VĐV (userId / phone) hoặc đội (teamId; đội trưởng nhận lời mời) vào giải; người được mời chấp nhận mới được đăng ký
export const inviteToTournament = (childId, { userId, phone, teamId, message }) =>
  post(`${url(childId)}/invitations`, { userId: userId || null, phone: phone || null, teamId: teamId || null, message: message || null })
export const getTournamentInvitations = async childId => (await getList(`${url(childId)}/invitations`)).items
export const cancelTournamentInvitation = invitationId => del(`/api/v1/tournaments/invitations/${path(invitationId)}`)
// BE bắt buộc lý do (gửi kèm thông báo cho người bị xóa), nhận qua ?reason=
export const removeParticipant = (id, participantId, reason) =>
  del(`${url(id)}/participants/${path(participantId)}?reason=${encodeURIComponent(reason)}`)
// Điểm danh theo trận (BE 01/12): { qrCode: "TM-…" | "TN-…" } hoặc { participantId, matchId? } (bỏ matchId = trận sớm nhất chưa điểm danh)
export const checkInParticipant = (id, { participantId = null, qrCode = null, matchId = null }) =>
  post(`${url(id)}/check-in`, { participantId, qrCode, matchId })
// Kiểm tra mã trước, không ghi gì: { canCheckIn, reason, fullName, avatarUrl, teamName, matchId, roundName, startTime, courtName }
export const previewCheckIn = (id, { participantId = null, qrCode = null, matchId = null }) =>
  post(`${url(id)}/check-in/preview`, { participantId, qrCode, matchId })

// ---------- Bốc thăm & nhánh đấu ----------
export const executeRandomPairing = id => post(`${url(id)}/execute-random-pairing`)
// format: KNOCKOUT | ROUND_ROBIN | GROUP_KNOCKOUT (trống = tự chọn). Loại trực tiếp có miễn đấu (bye).
// seeding: RANDOM | ELO | MANUAL (bỏ trống = BE tự chọn, giống defaultSeeding của GET /seeds)
export const generateBracket = (id, format, seeding) => {
  const query = new URLSearchParams({ ...(format ? { format } : {}), ...(seeding ? { seeding } : {}) }).toString()
  return post(`${url(id)}/generate-bracket${query ? `?${query}` : ''}`)
}
// GET /standings: [{ group, rows[{ rank, participantId, name, played, won, drawn, lost, points, diff, scored }] }]
export const getStandings = async id => {
  const data = await get(`${url(id)}/standings`)
  return Array.isArray(data) ? data : data ? [data] : []
}
// Trả về [{ label, matches: [{ id, a, b, scoreA, scoreB, sets, winnerId, status, court, time }] }] (dùng chung mapper với Admin).
export const getBracket = async id => toBracket(await get(`${url(id)}/bracket`))

// ---------- Trận đấu ----------
export const getMatch = matchId => get(`/api/v1/matches/${path(matchId)}`)
// UpdateMatchScoreRequest: sets, scoreP1, scoreP2, winnerId, tiebreakP1, tiebreakP2,
// resultType: NORMAL (mặc định) | WALKOVER (không ra sân, chỉ cần winnerId) | RETIRED (bỏ cuộc, tỉ số dở dang + winnerId).
// Hòa (chỉ vòng bảng / vòng tròn bóng đá): tỉ số bằng nhau, không gửi luân lưu → trận trả resultType = DRAW, winnerId = null.
export const updateMatchScore = (matchId, payload) => put(`/api/v1/matches/${path(matchId)}/score`, payload)
// Xếp sân cho trận: theo ca { courtSlotId } (trận chiếm trọn ca) hoặc tự đặt giờ { courtId, startTime, endTime }
// (khung giờ nằm trọn trong các ca liền nhau đã giữ / đã thuê của cùng sân, 5–720 phút).
export const assignMatchCourt = (matchId, slotOrTime) => put(`/api/v1/matches/${path(matchId)}/assign-court`,
  typeof slotOrTime === 'object' ? slotOrTime : { courtSlotId: slotOrTime })

// ---------- Giữ sân cho giải ----------
// TournamentCourtBlockRequest: courtIds, dateFrom, dateTo, startTime, endTime.
export const blockCourts = (id, payload) => post(`${url(id)}/court-blocks`, payload)
// Trả { data: { matchedSlots, ... }, message }: message báo số ca Ban tổ chức đã thuê vẫn giữ (chỉ Admin trả được).
export const releaseCourts = (id, payload) => postWithMessage(`${url(id)}/court-blocks/release`, payload)
export const getCourtSchedule = id => get(`${url(id)}/court-schedule`)

// PUT /api/v1/matches/{matchId}/officials: phân trọng tài cho trận
export const assignMatchOfficials = (matchId, staffIds) => put(`/api/v1/matches/${path(matchId)}/officials`, { staffIds })

// ---------- Nhân sự giải (trọng tài, người ghi điểm): người có accountId nhập được tỉ số ----------
export const getTournamentStaff = async id => (await getList(`${url(id)}/staff`)).items
// { fullName, phone, role: REFEREE | CHECKIN | OTHER, accountId?, usernameOrEmail?, note? } (CHECKIN bắt buộc tài khoản)
export const addTournamentStaff = (id, payload) => post(`${url(id)}/staff`, payload)
export const removeTournamentStaff = (id, staffId) => del(`${url(id)}/staff/${path(staffId)}`)
// PUT /api/v1/tournaments/{id}/staff/{staffId}: body giống thêm nhân sự (ghi đè toàn bộ)
export const updateTournamentStaff = (id, staffId, payload) => put(`${url(id)}/staff/${path(staffId)}`, payload)

// POST /auto-schedule: tự xếp ca + đề xuất trọng tài. Body không bắt buộc:
// matchMinutes (xếp nối nhau theo số phút, bỏ trống = mỗi trận một ca), startFrom (chỉ xếp từ giờ này),
// breakMinutes (nghỉ giữa 2 trận liền nhau trên cùng sân, cần matchMinutes),
// minRestMinutes (nghỉ tối thiểu của mỗi người giữa 2 trận, tính cả giải khác; bỏ trống = cấu hình Admin),
// includeLaterRounds (xếp luôn giờ dự kiến cho vòng sau chưa biết đấu thủ).
// Trả { data: { scheduled, unscheduled, refereesAssigned, missingReferee, tentative }, message }: message của BE nói rõ còn bao nhiêu trận chưa xếp được
export const autoScheduleTournament = (id, { matchMinutes, startFrom, breakMinutes, minRestMinutes, includeLaterRounds } = {}) => postWithMessage(`${url(id)}/auto-schedule`, {
  ...(matchMinutes ? { matchMinutes: Number(matchMinutes) } : {}),
  ...(startFrom ? { startFrom } : {}),
  ...(matchMinutes && breakMinutes ? { breakMinutes: Number(breakMinutes) } : {}),
  ...(minRestMinutes != null ? { minRestMinutes: Number(minRestMinutes) } : {}),
  ...(includeLaterRounds ? { includeLaterRounds: true } : {}),
})
// PUT /api/v1/matches/{matchId}/schedule: dời giờ trận đã xếp. startTime bắt buộc; endTime bỏ trống = giữ thời lượng, courtId bỏ trống = giữ sân
export const rescheduleMatch = (matchId, { startTime, endTime, courtId } = {}) => put(`/api/v1/matches/${path(matchId)}/schedule`, {
  startTime,
  ...(endTime ? { endTime } : {}),
  ...(courtId ? { courtId } : {}),
})
// Thiếu người khi hết hạn đăng ký: BTC chọn trong 24 giờ { decision: CANCEL | CONTINUE, reason? } (FE không dùng EXTEND: không cho gia hạn đăng ký)
export const decideRegistration = (id, payload) => post(`${url(id)}/registration-decision`, payload)

// ---------- Khiếu nại kết quả trận (BTC / Admin) ----------
// GET /tournaments/{id}/match-complaints?status=OPEN|ALL (khiếu nại các trận của giải). MatchComplaintResponse: id, matchId,
// tournamentId, tournamentName, roundName, participant1Name, participant2Name, winnerName, reporterId, reporterName, reason,
// description, evidenceImageUrls, status, resolutionNote, createdAt, resolvedAt.
export const getMatchComplaints = async (id, status = 'OPEN') => (await getList(`${url(id)}/match-complaints`, { status })).items
// POST /match-complaints/{id}/decide: { decision: ACCEPT | REJECT, note } (note bắt buộc). Người khiếu nại có 24 giờ chuyển Admin.
export const decideMatchComplaint = (complaintId, decision, note) => post(`/api/v1/match-complaints/${path(complaintId)}/decide`, { decision, note })
// POST /match-complaints/{id}/resolve: { action: KEEP_SCORE | UPDATE_SCORE, score (như PUT /score), note } — sửa tỉ số và đóng trong 1 bước
export const resolveMatchComplaint = (complaintId, { action, score, note }) =>
  post(`/api/v1/match-complaints/${path(complaintId)}/resolve`, { action, score: score || null, note: note || null })
