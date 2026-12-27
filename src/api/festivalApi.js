// Ngày hội đa môn (BE FestivalController) và hồ sơ Elo của người khác (GET /api/v1/ratings/users/{userId}).
// Docs BE: FE_LUONG_GIAI_DAU_MOI_DOT_2_5.md mục 11.
import { del, get, getWithMessage, path, post, postWithMessage, put, putWithMessage } from './owner/request.js'

const FESTIVALS = '/api/v1/festivals'
const festival = id => `${FESTIVALS}/${path(id)}`

// Công khai
export const getFestivals = () => get(FESTIVALS)
// tournaments[], medals[], multiSportAthletes[], canManage
export const getFestival = id => get(festival(id))
// Ngày hội tôi tổ chức
export const getMyFestivals = () => get(`${FESTIVALS}/mine`)

// { name, description, imageUrl, startDate, endDate }
// Trả { data: { id }, message } (message nhắc thêm giải vào ngày hội)
export const createFestival = payload => postWithMessage(FESTIVALS, payload)
export const updateFestival = (id, payload) => put(festival(id), payload)
// Xóa ngày hội không xóa giải
export const deleteFestival = id => del(festival(id))
// Chỉ thêm được giải do chính mình tổ chức
export const addFestivalTournament = (id, tournamentId) => post(`${festival(id)}/tournaments/${path(tournamentId)}`)
export const removeFestivalTournament = (id, tournamentId) => del(`${festival(id)}/tournaments/${path(tournamentId)}`)

// accountId, fullName, avatarUrl, unitName, tournaments
export const getFestivalMembers = id => get(`${festival(id)}/members`)
// Body là mảng [{ accountId, unitName }]; unitName trống = bỏ đơn vị
export const setFestivalUnits = (id, members = []) => putWithMessage(`${festival(id)}/units`, members)

// Hồ sơ vận động viên: userId, fullName, avatarUrl, sports[] (Elo cá nhân, position / totalRanked từng môn)
// Trả { data, message }: sports rỗng thì hiện message của BE
export const getUserRatings = userId => getWithMessage(`/api/v1/ratings/users/${path(userId)}`)
