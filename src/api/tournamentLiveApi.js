// Thao tác trên từng trận trong ngày thi đấu (docs BE: FE_TI_SO_HAI_BEN_XAC_NHAN.md, FE_LUONG_GIAI_DAU_MOI_DOT_2_5.md):
// gọi / thu hồi / bắt đầu trận, ghi điểm trực tiếp, xem trực tiếp, người chơi tự báo tỉ số, chấm trọng tài.
// Lỗi 409 = người khác vừa thao tác trên trận: error.data.data là dữ liệu mới nhất (vd tỉ số trực tiếp) để vẽ lại.
import { get, path, post, postWithMessage } from './owner/request.js'

const match = id => `/api/v1/matches/${path(id)}`

// ---------- Điều phối (BTC; start: cả trọng tài của trận) ----------
// courtId bỏ trống = hệ thống chọn sân. Trả { data, message }: message có sân, giờ bắt đầu và lưu ý nếu trận chưa sẵn sàng
export const callMatch = (matchId, courtId) => postWithMessage(`${match(matchId)}/call`, courtId ? { courtId } : {})
// holdMinutes: số phút Auto-Run không gọi lại trận này (BE mặc định 15)
export const uncallMatch = (matchId, holdMinutes) => post(`${match(matchId)}/uncall`, holdMinutes ? { holdMinutes: Number(holdMinutes) } : {})
export const startMatch = matchId => post(`${match(matchId)}/start`)

// ---------- Tỉ số trực tiếp ----------
// Công khai. tournamentId bỏ trống = mọi giải công khai
export const getLiveMatches = tournamentId => get('/api/v1/tournaments/live', { tournamentId })
export const getLiveScore = matchId => get(`${match(matchId)}/live`)
// { type: POINT | SERVE | PERIOD_END | YELLOW_CARD | RED_CARD, side, value, minute, playerId, lastSequence }
// Gửi lastSequence đang có; vẽ lại theo kết quả trả về, không tự cộng điểm trên máy
export const addLiveEvent = (matchId, event) => post(`${match(matchId)}/live/events`, event)
export const undoLiveEvent = matchId => post(`${match(matchId)}/live/undo`)
// Có luân lưu thì gửi { tiebreakP1, tiebreakP2 }
export const finishLive = (matchId, tiebreak) => post(`${match(matchId)}/live/finish`, tiebreak || {})

// ---------- Người chơi tự báo tỉ số (trận không có trọng tài) ----------
// payload giống PUT /matches/{id}/score: sets[] (hoặc scoreP1, scoreP2), tiebreakP1, tiebreakP2.
// scoreP1 luôn là điểm của participant1, không phải của người gửi. Không nhận WALKOVER / RETIRED.
export const reportMatchScore = (matchId, payload) => post(`${match(matchId)}/score-report`, payload)
export const confirmMatchScore = matchId => post(`${match(matchId)}/score-report/confirm`)
// reason bắt buộc, tối đa 500 ký tự
export const disputeMatchScore = (matchId, reason) => post(`${match(matchId)}/score-report/dispute`, { reason })

// ---------- Chấm trọng tài ----------
// canRate, rateUntil, referees[] (staffId, fullName, avatarUrl, myScore, myComment)
export const getMatchReferees = matchId => get(`${match(matchId)}/referees`)
// score 1–5; 1 và 2 sao phải có comment. Gửi lại = sửa phiếu
export const rateReferee = (matchId, { staffId, score, comment } = {}) =>
  post(`${match(matchId)}/referee-ratings`, { staffId, score: Number(score), ...(comment ? { comment } : {}) })
