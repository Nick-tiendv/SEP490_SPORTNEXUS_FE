import { useEffect, useState } from 'react'
import { confirmDialog } from '../../components/common/confirm.js'
import { toast } from 'sonner'
import {
  addParticipant,
  cancelTournament,
  cancelTournamentInvitation,
  checkInParticipant,
  createTournament,
  deleteTournament,
  executeRandomPairing,
  generateBracket,
  getBracket,
  getMatch,
  getMyTournaments,
  getParticipants,
  getSports,
  getStandings,
  getTournament,
  getTournamentInvitations,
  previewCheckIn,
  removeParticipant,
  updateMatchScore,
  updateTournamentInfo,
} from '../../api/owner'
import { getFacilities as getPublicFacilities } from '../../api/player/facilityApi.js'
import TournamentDocumentsField from './TournamentDocumentsField.jsx'
import { documentsPayload, missingDocumentError } from './tournamentDocuments.js'
import { isMatchWinner, toMatch, tournamentDocuments } from '../../api/admin/tournamentApi.js'
import { getMyVerification, verificationStatusOf } from '../../api/player/verificationApi.js'
import { Link, useSearchParams } from 'react-router-dom'
import { useOwnerContext } from '../Layout/ownerContext.js'
import { useCurrentUser } from '../../hooks/useCurrentUser.js'
import NoFacilityState from '../NoFacilityState.jsx'
import TournamentManagePanel from './TournamentManagePanel.jsx'
import AutoRunBoard from './AutoRunBoard.jsx'
import { estimateCapacity, getIncidents, getSeeds } from '../../api/tournamentOpsApi.js'
import CapacityNotice from './CapacityNotice.jsx'
import FacilityRequestsInbox from './FacilityRequestsInbox.jsx'
import SeedEditor from './SeedEditor.jsx'
import { SEEDING_LABEL } from '../../components/tournament/drawVerify.js'
import { watchTournament } from '../../api/realtimeHub.js'
import SportFormatInfo from '../../components/common/SportFormatInfo.jsx'
import FacilityPicker from './FacilityPicker.jsx'
import BracketBoard from '../../components/tournament/BracketBoard.jsx'
import { FORMAT_LABEL, MATCH_MINUTES_MAX, MATCH_MINUTES_MIN, SESSIONS, TEST_RULES, canOrganizerCancel, checkInGate, organizerBlockReason, dateLimits, dateTimeForApi, deadlineForApi, defaultDeadline, estimateMatches, formatError, formatWarning, minScheduleDate, normalizeFormat, isTeamRegistration, registrationLabel, registrationOptions, isSinglesOrDoublesSport, CUSTOM_TEAM_SIZE_MIN, CUSTOM_TEAM_SIZE_MAX, scoreLayout, suggestFormat, validateSchedule, validateTestTimes, validateTournamentDates } from './tournamentRules.js'
import ScheduleCourtField from './ScheduleCourtField.jsx'
import TournamentQrCheckIn from '../../components/common/TournamentQrCheckIn.jsx'
import { formatDateTime, formatTime } from '../shared.js'
import { lookupAccountByPhone } from '../../api/player/bookingApi.js'
import { useRules } from '../../hooks/useRules.js'
import { formatMinutes } from '../../utils/systemRules.js'

// Cấp giải: Bán chuyên / Chuyên nghiệp để trống Elo tối thiểu / số trận giải tối thiểu thì BE lấy mặc định
// theo quy tắc Admin (EloSemiPro… / EloPro…); Elo tối đa không bắt buộc.
const TIER_HINT = 'Để trống Elo tối thiểu hoặc số trận giải tối thiểu thì lấy mặc định do Admin cấu hình. Elo tối đa không bắt buộc.'
const TIERS = [
  { key: 'AMATEUR', label: 'Phong trào (Amateur)', hint: 'Không xét Elo.' },
  { key: 'SEMI_PRO', label: 'Bán chuyên (Semi-pro)', hint: TIER_HINT, ruleMinRating: 'EloSemiProMinRating', ruleMinMatches: 'EloSemiProMinMatches' },
  { key: 'PRO', label: 'Chuyên nghiệp (Pro)', hint: TIER_HINT, ruleMinRating: 'EloProMinRating', ruleMinMatches: 'EloProMinMatches' },
]
const TIER_LABEL = Object.fromEntries(TIERS.map((tier) => [tier.key, tier.label]))
const PURPOSES = [
  { key: 'EXCHANGE', label: 'Giao lưu' },
  { key: 'COMMERCIAL', label: 'Thương mại' },
  { key: 'DEVELOPMENT', label: 'Phát triển chuyên môn (từ Bán chuyên)' },
  { key: 'INTERNAL', label: 'Nội bộ (chỉ người được mời, BTC được thi đấu)' },
]
const INVITATION_STATUS = { PENDING: 'Chờ phản hồi', ACCEPTED: 'Đã nhận', DECLINED: 'Từ chối', CANCELLED: 'Đã thu hồi' }
const BRACKET_FORMATS = Object.entries(FORMAT_LABEL).map(([key, label]) => ({ key, label }))
const RESULT_TYPES = [
  { key: 'NORMAL', label: 'Thi đấu bình thường' },
  { key: 'WALKOVER', label: 'Xử thắng (đối thủ không ra sân)' },
  { key: 'RETIRED', label: 'Bỏ cuộc giữa trận' },
]
// Không còn bước chủ sân duyệt (nhóm chốt 23/11, đã báo BE bỏ): PENDING_OWNER / PENDING_ADMIN đều hiện là chờ Admin.
const PENDING_APPROVAL = { label: 'Chờ Admin duyệt', bg: '#FEF3C7', color: '#B45309' }
const APPROVAL = {
  PENDING: PENDING_APPROVAL,
  PENDING_OWNER: PENDING_APPROVAL,
  PENDING_ADMIN: PENDING_APPROVAL,
  REJECTED: { label: 'Bị từ chối', bg: '#FEE2E2', color: '#B91C1C' },
}
const isPendingApproval = (value) => String(value || '').toUpperCase().startsWith('PENDING')
const fold = (text) => String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
const isFootball = (name) => /bong da|futsal|football|soccer/.test(fold(name))
const optionalInt = (value) => (value === '' || value == null ? null : Number(value))

const STATUS = {
  OPEN: { label: 'Đang nhận đăng ký', bg: '#DCFCE7', color: '#15803D' },
  IN_PROGRESS: { label: 'Đang thi đấu', bg: '#DBEAFE', color: '#1D4ED8' },
  FINISHED: { label: 'Đã kết thúc', bg: '#F1F5F9', color: '#334155' },
  CANCELLED: { label: 'Đã hủy', bg: '#FEE2E2', color: '#B91C1C' },
}
// Nhóm giải trong danh sách: theo trạng thái thật của giải, giải chưa được Admin duyệt (hoặc bị từ chối) gom riêng
const LIST_GROUPS = [
  { key: 'IN_PROGRESS', label: 'Đang thi đấu' },
  { key: 'OPEN', label: 'Đang nhận đăng ký' },
  { key: 'PENDING', label: 'Chờ duyệt' },
  { key: 'FINISHED', label: 'Đã kết thúc' },
  { key: 'CANCELLED', label: 'Đã hủy' },
]
const listGroupOf = (item) => {
  const status = String(item.status || '').toUpperCase()
  const approval = String(item.approvalStatus || '').toUpperCase()
  if (status === 'CANCELLED' || status === 'FINISHED') return status
  if (isPendingApproval(approval) || approval === 'REJECTED') return 'PENDING'
  return status === 'IN_PROGRESS' ? 'IN_PROGRESS' : 'OPEN'
}
const shortDate = (value) => (value ? new Date(value).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) : '')
const statusOf = (value) => STATUS[String(value || '').toUpperCase()] || { label: value || '—', bg: '#F1F5F9', color: '#475569' }

const formatVND = (num) => new Intl.NumberFormat('vi-VN').format(Number(num) || 0) + ' Điểm'
const parseAmount = (text) => Number(String(text).replace(/\D/g, '')) || 0
const formatAmountInput = (text) => {
  const amount = parseAmount(text)
  return amount ? new Intl.NumberFormat('vi-VN').format(amount) : ''
}
const prizeTotal = (prizes) => (prizes || []).reduce((sum, prize) => sum + (Number(prize.rewardAmount) || 0), 0)

// Giải 1 tầng (BE 24/11, FE_CHANGES_TOURNAMENT_1_TANG): 1 giải = 1 nội dung thi đấu, không còn bảng đấu con.
// Số người tối thiểu cố định 4: hết hạn đăng ký mà chưa đủ thì BE hỏi BTC có tiếp tục không.
const MIN_PARTICIPANTS = 4
const emptyForm = (categoryId = '') => ({
  name: '', facilityId: '', categoryId, startDate: '', endDate: '', registrationDeadline: '', startTime: '', deadlineTime: '', rules: '',
  tier: 'AMATEUR', purpose: 'EXCHANGE', minRating: '', maxRating: '', minRatedMatches: '',
  registration: '', customTeamSize: '', sportFormatId: '', maxParticipants: 8, format: '', entryFee: '', prizes: [{ position: 'Vô địch', rewardAmount: '' }],
  // Hồ sơ gửi Admin duyệt theo ô: { RULES | STAFF_LIST | PLAN | CONTRACT: { url, fileName, size } }
  documents: {}, schedule: [],
  // Nhân sự gửi kèm khi tạo: [{ id, role, phone, fullName, accountId }]. Trọng tài / điểm danh: tìm tài khoản theo số điện thoại
  staffs: [],
})
const CREATE_STAFF_ROLES = [['CHECKIN', 'Điểm danh'], ['REFEREE', 'Trọng tài'], ['OTHER', 'Khác']]

// Các tab của màn quản lý giải, key là giá trị ?panel= (thông báo mở thẳng tab qua tham số này)
const TOURNAMENT_PANELS = [
  { key: 'overview', label: 'Tổng quan', icon: 'dashboard' },
  { key: 'schedule', label: 'Lịch và sân', icon: 'calendar_month' },
  // Chỉ khi giải đang diễn ra (BE trả 400 với giải ở trạng thái khác)
  { key: 'dispatch', label: 'Điều phối', icon: 'sports_score' },
  { key: 'incidents', label: 'Sự cố', icon: 'report' },
  { key: 'staff', label: 'Nhân sự', icon: 'badge' },
  // Chỉ khi giải đã chạy (trước đó chưa có số liệu); chủ sân có giải mượn sân cũng xem được phần của cơ sở mình
  { key: 'report', label: 'Báo cáo', icon: 'analytics' },
]
const REPORT_STATUSES = ['IN_PROGRESS', 'FINISHED', 'COMPLETED']

// Tải dữ liệu theo khóa: đổi khóa thì tải lại, giữ dữ liệu cũ trong lúc chờ.
function useLoad(load, key, enabled = true) {
  const [state, setState] = useState(null) // { key, data, error }
  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    load()
      .then((data) => !cancelled && setState({ key, data, error: '' }))
      .catch((error) => !cancelled && setState({ key, data: null, error: error.message }))
    return () => { cancelled = true }
    // `key` mã hóa mọi tham số của `load`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled])
  return { data: state?.data ?? null, error: state?.key === key ? state.error : '', loading: state?.key !== key, key: state?.key }
}

// Trang của chủ sân (/owner/tournament): giải của cơ sở đang chọn
export default function CreateAutomatedTournament() {
  const { facilityId, facility, refreshWallet, loading, ownerLocked } = useOwnerContext()
  return <TournamentWorkspace mode="owner" facilityId={facilityId} facility={facility} refreshWallet={refreshWallet} layoutLoading={loading} ownerLocked={ownerLocked} />
}

// Màn tổ chức giải dùng chung cho chủ sân và người chơi.
// mode = "player": người chơi làm Ban tổ chức — xem mọi giải mình tạo, chọn cơ sở khi tạo, giải chờ Admin duyệt,
// không giữ sân (court-blocks chỉ dành cho chủ sân / Admin).
// ownerLocked: chủ sân bị Admin khóa → cơ sở tạm ngừng nhận giải đấu mới.
export function TournamentWorkspace({ mode = 'owner', facilityId: ownerFacilityId, facility: ownerFacility, refreshWallet: refreshOwnerWallet, layoutLoading = false, embedded = false, ownerLocked = false }) {
  const isPlayer = mode === 'player'
  const rules = useRules() // vẽ lại nhãn buổi / hạn đăng ký khi Admin đổi quy tắc
  // Người chơi cần Fair Play ≥ TournamentMinOrganizerFairPlay (Admin chỉnh) mới được tạo giải (GET /api/auth/me → fairPlayScore)
  const currentUser = useCurrentUser()
  const fairPlayBlock = isPlayer ? organizerBlockReason(currentUser.fairPlayScore) : ''
  // Người chơi cần CCCD được Admin duyệt mới tổ chức giải (BE chặn khi tạo giải). Lỗi tải trạng thái thì không chặn, để BE quyết.
  const kycLoad = useLoad(() => getMyVerification(), 'kyc', isPlayer)
  const kycStatus = !kycLoad.loading && !kycLoad.error ? verificationStatusOf(kycLoad.data) : ''
  const kycBlock = isPlayer && kycStatus && kycStatus !== 'APPROVED'
    ? (kycStatus === 'PENDING' ? 'Hồ sơ xác minh danh tính (CCCD) đang chờ Admin duyệt.' : 'Cần xác minh danh tính (CCCD) và được Admin duyệt để tổ chức giải.')
    : ''
  const organizerBlock = [fairPlayBlock, kycBlock].filter(Boolean).join(' ')
  const refreshWallet = refreshOwnerWallet || (async () => {})
  const facilityId = isPlayer ? '' : ownerFacilityId
  const facility = isPlayer ? null : ownerFacility
  const [listToken, setListToken] = useState(0)
  const [childToken, setChildToken] = useState(0)
  // Giải và tab đang mở nằm trên địa chỉ trang (?tournamentId=&panel=) để thông báo mở thẳng đúng giải, đúng tab.
  // Giữ nguyên các tham số khác (trang người chơi có ?tab=organize).
  const [searchParams, setSearchParams] = useSearchParams()
  const setParam = (key, value) => setSearchParams((prev) => {
    const next = new URLSearchParams(prev)
    if (value) next.set(key, value)
    else next.delete(key)
    // ?matchId= (trận cần làm nổi từ thông báo) chỉ đúng với giải / tab vừa mở
    if (key === 'tournamentId' || key === 'panel') next.delete('matchId')
    return next
  }, { replace: true })
  const selectedTournamentId = searchParams.get('tournamentId')
  const setSelectedTournamentId = (id) => setParam('tournamentId', id)

  const [sportsToken, setSportsToken] = useState(0)
  // Chủ sân: 'mine' = giải mình tổ chức; 'facility' = giải người khác tổ chức tại cơ sở (chỉ xem và giữ sân)
  const [scope, setScope] = useState('mine')
  const [listFilter, setListFilter] = useState('ALL')
  const facilityScope = !isPlayer && scope === 'facility'
  const tournamentsLoad = useLoad(() => getMyTournaments(facilityScope ? 'facility' : undefined), `${listToken}|${scope}`)
  const sportsLoad = useLoad(() => getSports(), `sports|${sportsToken}`)
  const sports = sportsLoad.data || []

  // Giải của cơ sở đang chọn, mới nhất lên trước
  // scope=facility: BE đã lọc giải tại cơ sở của mình, gồm cả giải thuê sân mình làm cơ sở phụ (facilityId là cơ sở chính của giải)
  const tournaments = (tournamentsLoad.data || []).filter((item) => isPlayer || facilityScope || String(item.facilityId) === String(facilityId))
  // Người chơi chọn cơ sở tổ chức khi tạo giải
  const facilitiesLoad = useLoad(() => getPublicFacilities(), 'facilities', isPlayer)
  const publicFacilities = (facilitiesLoad.data || []).filter((f) => !f.approvalStatus || String(f.approvalStatus).toUpperCase() === 'APPROVED')
  const tournament = tournaments.find((item) => item.id === selectedTournamentId) || tournaments[0] || null
  // Chủ sân mở từ thông báo một giải không do mình tổ chức (?tournamentId=): chuyển sang "Giải tại sân của tôi" một lần
  const notInMine = !isPlayer && !!facilityId && scope === 'mine' && !!selectedTournamentId && tournamentsLoad.key === `${listToken}|mine` && !!tournamentsLoad.data
    && !tournaments.some((item) => item.id === selectedTournamentId)
  useEffect(() => {
    if (notInMine) Promise.resolve().then(() => setScope('facility'))
  }, [notInMine])
  // Bộ lọc trạng thái hết giải (vd vừa hủy giải cuối cùng của nhóm) thì quay về Tất cả
  const activeFilter = tournaments.some((item) => listGroupOf(item) === listFilter) ? listFilter : 'ALL'
  // Chi tiết giải mẹ: my-tournaments không trả thể thức đã chốt, file điều lệ và lịch sân yêu cầu
  const detailKey = `detail|${tournament?.id}|${listToken}`
  const detailLoad = useLoad(() => getTournament(tournament.id), detailKey, !!tournament?.id)
  const detail = detailLoad.key === detailKey ? detailLoad.data : null
  // Giải 1 tầng: thể thức, lệ phí, người tham gia, sơ đồ nằm ngay ở giải
  const child = tournament
  const childStatus = String(child?.status || '').toUpperCase()
  const childId = child?.id || ''
  // Giải người khác tổ chức tại sân mình: chủ sân chỉ xem và giữ sân, không thao tác thi đấu
  const canManage = isPlayer || tournament?.isOrganizer !== false
  // Tab đang mở (?panel=); giải người khác tổ chức tại sân mình chỉ có Lịch và sân, Báo cáo
  const hasReport = REPORT_STATUSES.includes(childStatus)
  const panels = TOURNAMENT_PANELS.filter((item) => {
    if (item.key === 'report') return hasReport
    if (!canManage) return item.key === 'schedule'
    return item.key !== 'dispatch' || childStatus === 'IN_PROGRESS'
  })
  const panel = panels.find((item) => item.key === searchParams.get('panel'))?.key || panels[0].key
  const isInternal = String(tournament?.purpose || '').toUpperCase() === 'INTERNAL'
  const [invitationsToken, setInvitationsToken] = useState(0)
  const invitationsLoad = useLoad(() => getTournamentInvitations(childId), `inv|${childId}|${invitationsToken}`, !!childId && isInternal && canManage)
  const invitations = invitationsLoad.key?.startsWith(`inv|${childId}`) ? invitationsLoad.data || [] : []
  const [feeInput, setFeeInput] = useState('')

  const participantsLoad = useLoad(() => getParticipants(childId), `${childId}|${childToken}`, !!childId)
  const bracketLoad = useLoad(() => getBracket(childId), `${childId}|${childToken}`, !!childId)
  const participants = participantsLoad.key?.startsWith(childId) ? participantsLoad.data || [] : []
  // Giải đội: BE trả mỗi thành viên 1 dòng (chung teamId) → gom 1 dòng / đội để đếm suất và hiển thị (xóa / điểm danh 1 dòng là cả đội)
  const entries = participants.filter((p, index, all) => !p.teamId || all.findIndex((x) => x.teamId === p.teamId) === index)
  const rounds = bracketLoad.key?.startsWith(childId) ? bracketLoad.data || [] : []
  // Bảng xếp hạng vòng bảng / vòng tròn: tải lại cùng sơ đồ (sau mỗi lần nhập tỉ số)
  const hasGroupStage = rounds.some((round) => round.stage === 'GROUP')
  const standingsLoad = useLoad(() => getStandings(childId), `st|${childId}|${childToken}`, !!childId && hasGroupStage)
  const standings = standingsLoad.key?.startsWith(`st|${childId}|`) ? standingsLoad.data || [] : []
  // Sự cố của giải (BE chỉ phát hiện khi giải đang diễn ra / vừa xong): tải ở đây để đếm trên tab Sự cố.
  // includeResolved: kèm sự cố đã đóng gần đây (BE trả tối đa 50, sự cố đang mở luôn ở đầu)
  const [incidentToken, setIncidentToken] = useState(0)
  const incidentsEnabled = canManage && ['IN_PROGRESS', 'FINISHED'].includes(childStatus)
  // childToken: sơ đồ tải lại sau mỗi lần nhập tỉ số / thao tác → tải lại sự cố (GET incidents quét lại ngay)
  const incidentsKey = `inc|${childId}|${incidentToken}|${childToken}`
  const incidentsLoad = useLoad(() => getIncidents(childId, { includeResolved: true }), incidentsKey, incidentsEnabled && !!childId)
  const incidents = incidentsEnabled && incidentsLoad.key?.startsWith(`inc|${childId}|`)
    ? { data: incidentsLoad.data, error: incidentsLoad.error, loading: incidentsLoad.loading }
    : { data: null, error: '', loading: incidentsEnabled }
  const openIncidents = (incidents.data || []).filter((item) => !item.resolvedAt).length
  const refreshIncidents = () => setIncidentToken((value) => value + 1)
  // incidentsChanged: BE quét thấy sự cố mới / sự cố tự đóng. Nối lại sau mất mạng thì tải lại (sự kiện lỡ không gửi lại)
  useEffect(() => {
    if (!incidentsEnabled || !childId) return undefined
    const bump = () => setIncidentToken((value) => value + 1)
    return watchTournament(childId, { incidentsChanged: bump }, { onReconnected: bump })
  }, [incidentsEnabled, childId])

  const [busy, setBusy] = useState(false)
  const [newParticipant, setNewParticipant] = useState('')
  const [scoreMatch, setScoreMatch] = useState(null) // match đang nhập điểm
  const [scoreSets, setScoreSets] = useState([])
  const [scoreResultType, setScoreResultType] = useState('NORMAL')
  const [scoreWinnerId, setScoreWinnerId] = useState('')
  const [tiebreak, setTiebreak] = useState({ a: '', b: '' })
  // Thể thức đã chốt lúc tạo giải (defaultBracketFormat) thì không đổi được (BE trả 400).
  // Giải cũ chưa chốt: BTC chọn ở bước sinh sơ đồ, mặc định theo gợi ý từ số đấu thủ.
  const [bracketChoice, setBracketChoice] = useState({ childId: null, format: '' })
  const lockedFormat = normalizeFormat(detail?.defaultBracketFormat)
  const bracketFormat = lockedFormat || (bracketChoice.childId === childId && bracketChoice.format ? bracketChoice.format : suggestFormat(entries.length))
  const bracketError = formatError(bracketFormat, entries.length)
  const bracketWarning = formatWarning(bracketFormat, entries.length)
  // Cách xếp khi sinh sơ đồ (RANDOM | ELO | MANUAL): mặc định theo defaultSeeding của GET /seeds; Xếp tay thì sửa hạt giống ở SeedEditor
  const [seedsToken, setSeedsToken] = useState(0)
  const seedsEnabled = canManage && childStatus === 'OPEN' && entries.length >= 2
  const seedsKey = `seeds|${childId}|${childToken}|${seedsToken}`
  const seedsLoad = useLoad(() => getSeeds(childId), seedsKey, seedsEnabled)
  const seeds = seedsEnabled && seedsLoad.key?.startsWith(`seeds|${childId}|`) ? seedsLoad.data : null
  const [seedingChoice, setSeedingChoice] = useState({ childId: null, value: '' })
  const seeding = (seedingChoice.childId === childId && seedingChoice.value) || String(seeds?.defaultSeeding || '').toUpperCase()
  const [cancelReason, setCancelReason] = useState('')
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [form, setForm] = useState(() => emptyForm())
  // Lỗi 409 khi gửi giải: các ca vừa bị đặt mất; tăng courtReload để các ô chọn sân tải lại và bỏ sân không còn trống
  const [scheduleConflicts, setScheduleConflicts] = useState([])
  const [courtReload, setCourtReload] = useState(0)

  const showToast = (msg, type = 'success') => (type === 'error' ? toast.error(msg) : toast.success(msg))

  const runAction = async (action, successMessage, { reloadList = false, reloadChild = true, after, onError } = {}) => {
    setBusy(true)
    try {
      const result = await action()
      showToast(typeof successMessage === 'function' ? successMessage(result) : successMessage)
      if (reloadList) setListToken((value) => value + 1)
      if (reloadChild) setChildToken((value) => value + 1)
      after?.()
      return true
    } catch (error) {
      showToast(error.message, 'error')
      onError?.(error)
      return false
    } finally {
      setBusy(false)
    }
  }

  // ---------- Người tham gia ----------
  const isTeamCategory = child?.categoryType === 'PREMADE_TEAMS'
  // Giải nội bộ: BTC gửi lời mời (BE không thêm thẳng); người được mời chấp nhận mới vào giải và đóng lệ phí
  const handleAddParticipant = (event) => {
    event.preventDefault()
    const value = newParticipant.trim()
    if (!value) return
    runAction(
      () => addParticipant(childId, isTeamCategory ? { userId: null, phone: null, teamId: value } : { userId: null, phone: value, teamId: null }),
      isTeamCategory ? 'Đã gửi lời mời tới đội trưởng.' : 'Đã gửi lời mời tới vận động viên.',
      { reloadChild: false, after: () => { setNewParticipant(''); setInvitationsToken((v) => v + 1) } },
    )
  }
  const handleCancelInvitation = (invitation) =>
    runAction(() => cancelTournamentInvitation(invitation.id), 'Đã thu hồi lời mời.', { reloadChild: false, after: () => setInvitationsToken((v) => v + 1) })
  // Lệ phí: chỉ sửa khi giải còn mở và chưa có ai đăng ký
  const handleSaveFee = (event) => {
    event.preventDefault()
    runAction(() => updateTournamentInfo(childId, { entryFee: parseAmount(feeInput) }), 'Đã cập nhật lệ phí.', { reloadList: true, after: () => setFeeInput('') })
  }
  const handleRemoveParticipant = async (participant) => {
    const name = participant.teamName || participant.fullName
    // BE bắt buộc lý do, gửi kèm thông báo cho người bị xóa (hoàn 100% lệ phí)
    const reason = await confirmDialog(`Xóa "${name}" khỏi giải? Lệ phí được hoàn 100%, người bị xóa nhận thông báo kèm lý do.`, { input: 'Lý do xóa (bắt buộc)' })
    if (!reason) return
    runAction(() => removeParticipant(childId, participant.participantId, reason),`Đã xóa "${name}" khỏi giải.`, { reloadList: true })
  }
  const handleCheckIn = (participant) =>
    runAction(() => checkInParticipant(childId, { participantId: participant.participantId, qrCode: null }), `Đã điểm danh "${participant.teamName || participant.fullName}".`)
  // Quét / nhập mã QR của trận (TM-…) hoặc mã vé cũ (TN-…): kiểm tra trước (preview) rồi mới điểm danh
  const handlePreviewCode = (qrCode) => previewCheckIn(childId, { qrCode })
  const handleCheckInByCode = (qrCode) =>
    runAction(() => checkInParticipant(childId, { qrCode }), (res) => `Đã điểm danh${res?.fullName ? ` "${res.teamName || res.fullName}"` : ''}${res?.roundName ? ` (${res.roundName})` : ''}.`)
  // Điểm danh tay từ sơ đồ: gửi kèm matchId của trận (GET /bracket chỉ có tên đấu thủ → tìm participantId theo tên)
  const handleCheckInSide = (match, side) => {
    const participant = participants.find((p) => (side.id ? String(p.participantId) === String(side.id) : (p.teamName || p.fullName) === side.name))
    if (!participant) {
      showToast(`Không tìm thấy "${side.name}" trong danh sách người tham gia.`, 'error')
      return
    }
    runAction(() => checkInParticipant(childId, { participantId: participant.participantId, matchId: match.id }), `Đã điểm danh "${side.name}" cho trận này.`)
  }

  // ---------- Bốc thăm & chốt nhánh ----------
  const handleRandomPairing = () => runAction(() => executeRandomPairing(childId), 'Bốc thăm ghép đôi hoàn tất, các cặp đấu đã được tạo.', { reloadList: true })
  const handleGenerateBracket = async () => {
    if (!(await confirmDialog('Chốt danh sách và sinh sơ đồ nhánh đấu? Sau bước này không thể thêm / xóa người tham gia.'))) return
    runAction(() => generateBracket(childId, bracketFormat, seeding || undefined), 'Đã chốt danh sách và sinh sơ đồ nhánh đấu. Giải chuyển sang Đang thi đấu. Biên bản bốc thăm đã được công bố.', { reloadList: true })
  }

  // ---------- Nhập tỉ số ----------
  // walkover: mở từ sự cố "chưa điểm danh" → chọn sẵn Xử thắng, BTC tự chọn bên thắng
  const openScoreModal = async (match, options) => {
    const walkover = options?.walkover === true
    if (match.scoredByReferee && String(match.status).toUpperCase() === 'FINISHED') {
      showToast('Tỉ số trận này do trọng tài nhập nên không sửa được. Nếu sai, đấu thủ gửi khiếu nại kết quả để xử lý.', 'error')
      return
    }
    // GET /bracket không kèm id đấu thủ → lấy chi tiết trận để chọn người thắng.
    // Trận chờ xác nhận tỉ số: lấy thêm scoreReports[] (tỉ số hai bên tự báo) để BTC bấm điền sẵn.
    if (!match.a.id || !match.b.id || String(match.status).toUpperCase() === 'PENDING_CONFIRM') {
      try {
        const data = await getMatch(match.id)
        const raw = Array.isArray(data) ? data[0] : data
        const detail = toMatch(raw)
        match = { ...match, a: detail.a, b: detail.b, winnerId: detail.winnerId, scoreReports: raw?.scoreReports || [] }
      } catch (error) {
        showToast(error?.message || 'Không tải được thông tin trận.', 'error')
        return
      }
    }
    setScoreMatch(match)
    setScoreSets(match.sets?.length ? match.sets.map((set) => ({ a: String(set.a ?? ''), b: String(set.b ?? '') })) : [{ a: '', b: '' }])
    setScoreResultType(['WALKOVER', 'RETIRED'].includes(match.resultType) ? match.resultType : 'NORMAL')
    setScoreWinnerId(match.winnerId || '')
    setTiebreak({ a: match.tiebreakA != null ? String(match.tiebreakA) : '', b: match.tiebreakB != null ? String(match.tiebreakB) : '' })
    const gate = gateOf(match)
    if (gate?.mode === 'WALKOVER_ONLY') {
      setScoreResultType('WALKOVER')
      setScoreWinnerId(gate.present[0].id)
    } else if (walkover) {
      setScoreResultType('WALKOVER')
      setScoreWinnerId('')
    }
  }
  // Mở hộp nhập tỉ số theo id trận (bảng điều phối, trung tâm sự cố)
  const openScoreById = (matchId, options) => {
    const match = rounds.flatMap((round) => round.matches || []).find((item) => String(item.id) === String(matchId))
    if (match) openScoreModal(match, options)
    else showToast('Không tìm thấy trận trong sơ đồ, hãy tải lại trang.', 'error')
  }
  // Điền sẵn tỉ số một bên đã tự báo (scores của BE: setNumber 99 / isTiebreak là luân lưu)
  const applyScoreReport = (report) => {
    const scores = report.scores || []
    const isShootout = (s) => s.isTiebreak || s.setNumber === 99
    const sets = scores.filter((s) => !isShootout(s)).map((s) => ({ a: String(s.scoreP1 ?? ''), b: String(s.scoreP2 ?? '') }))
    const shootout = scores.find(isShootout)
    setScoreResultType('NORMAL')
    setScoreSets(sets.length ? sets : [{ a: '', b: '' }])
    setTiebreak(shootout ? { a: String(shootout.scoreP1 ?? ''), b: String(shootout.scoreP2 ?? '') } : { a: '', b: '' })
  }
  // 409: người khác (đấu thủ xác nhận, BTC khác) vừa thao tác trên trận → tải lại trận, giữ hộp thoại và tỉ số đang nhập
  const reloadScoreMatch = async (id) => {
    setChildToken((value) => value + 1)
    try {
      const data = await getMatch(id)
      const raw = Array.isArray(data) ? data[0] : data
      setScoreMatch((prev) => (prev?.id === id ? { ...prev, status: raw?.status ?? prev.status, scoreReports: raw?.scoreReports || [] } : prev))
    } catch {
      // Không tải lại được thì giữ nguyên, thông báo lỗi 409 đã hiện
    }
  }
  // Chưa điểm danh thì không thi đấu (trận đã có kết quả thì không xét lại)
  const gateOf = (match) => (match && String(match.status).toUpperCase() !== 'FINISHED' ? checkInGate([match.a, match.b], participants) : null)
  const scoreGate = gateOf(scoreMatch)
  const scoreGateMode = scoreGate?.mode || 'OK'
  const footballMatch = isFootball(tournament?.categoryName)
  const groupStageMatch = scoreMatch?.stage === 'GROUP' || (rounds.length > 0 && rounds.every((round) => round.stage === 'GROUP'))
  // Giải có thể thức (detail.scoring): số ván / hiệp cố định, khóa ván thừa, hiệp phụ và luân lưu theo thể thức; không có thì nhập tự do như cũ
  const scoreFormat = scoreLayout(detail?.scoring, scoreSets, { isGroupStage: groupStageMatch })
  const scoreRows = scoreFormat ? scoreFormat.rows : scoreSets
  const scoreMaxPoints = scoreFormat?.maxPoints || null
  const setScoreCell = (index, side, raw) => {
    const digits = raw.replace(/\D/g, '')
    const value = scoreMaxPoints && digits !== '' && Number(digits) > scoreMaxPoints ? String(scoreMaxPoints) : digits
    setScoreSets(scoreRows.map((item, i) => (i === index ? { ...item, [side]: value } : item)))
  }
  // Tổng tỉ số các hiệp đang nhập (để biết trận hòa → luân lưu / hòa vòng bảng)
  const scoreTotals = scoreRows.reduce((sum, set) => ({ a: sum.a + (Number(set.a) || 0), b: sum.b + (Number(set.b) || 0) }), { a: 0, b: 0 })
  const scoreFilled = scoreRows.some((set) => set.a !== '' || set.b !== '')
  const scoreLevel = scoreResultType === 'NORMAL' && scoreFilled && scoreTotals.a === scoreTotals.b
  const needsTiebreak = scoreFormat ? scoreResultType === 'NORMAL' && scoreFormat.showShootout : scoreLevel && footballMatch && !groupStageMatch
  const isDrawResult = scoreFormat ? scoreResultType === 'NORMAL' && scoreFormat.isDraw : scoreLevel && footballMatch && groupStageMatch
  const handleSaveScore = (event) => {
    event.preventDefault()
    if (scoreGateMode === 'BLOCKED' || (scoreGateMode === 'WALKOVER_ONLY' && (scoreResultType !== 'WALKOVER' || scoreWinnerId !== scoreGate.present[0].id))) {
      showToast(scoreGate.message, 'error')
      return
    }
    const sets = (scoreFormat ? scoreFormat.submitRows : scoreSets)
      .filter((set) => set.a !== '' || set.b !== '')
      .map((set, index) => ({ setNumber: index + 1, scoreP1: Number(set.a) || 0, scoreP2: Number(set.b) || 0 }))
    const payload = { sets: [], scoreP1: null, scoreP2: null, winnerId: null, tiebreakP1: null, tiebreakP2: null, resultType: scoreResultType }
    if (scoreResultType === 'WALKOVER') {
      // Không ra sân: chỉ cần người thắng
      if (!scoreWinnerId) { showToast('Chọn bên được xử thắng.', 'error'); return }
      payload.winnerId = scoreWinnerId
    } else {
      if (!sets.length) { showToast('Vui lòng nhập tỉ số ít nhất 1 hiệp.', 'error'); return }
      payload.sets = sets
      if (scoreResultType === 'RETIRED') {
        if (!scoreWinnerId) { showToast('Chọn bên thắng (bên còn lại bỏ cuộc).', 'error'); return }
        payload.winnerId = scoreWinnerId
      } else if (needsTiebreak) {
        // Loại trực tiếp hòa vẫn phải có luân lưu
        if (tiebreak.a === '' || tiebreak.b === '' || tiebreak.a === tiebreak.b) { showToast('Trận loại trực tiếp hòa: nhập tỉ số luân lưu (không được bằng nhau).', 'error'); return }
        payload.tiebreakP1 = Number(tiebreak.a)
        payload.tiebreakP2 = Number(tiebreak.b)
      }
    }
    runAction(
      () => updateMatchScore(scoreMatch.id, payload),
      isDrawResult ? 'Đã ghi nhận trận hòa.' : 'Đã cập nhật tỉ số. Elo sẽ được cập nhật sau khi hết hạn khiếu nại (15 – 20 phút).',
      { reloadList: true, after: () => { setScoreMatch(null); refreshWallet().catch(() => {}) }, onError: (error) => { if (error?.status === 409) reloadScoreMatch(scoreMatch.id) } },
    )
  }

  // ---------- Hủy / xóa giải ----------
  const handleCancelTournament = (event) => {
    event.preventDefault()
    if (!cancelReason.trim()) {
      showToast('Vui lòng nhập lý do hủy giải.', 'error')
      return
    }
    runAction(() => cancelTournament(tournament.id, cancelReason.trim()), 'Đã hủy giải, hoàn lệ phí cho người tham gia.', {
      reloadList: true,
      after: () => { setShowCancelModal(false); setCancelReason(''); refreshWallet().catch(() => {}) },
    })
  }
  const handleDeleteTournament = async () => {
    if (!(await confirmDialog(`Xóa vĩnh viễn giải "${tournament.name}"?`))) return
    runAction(() => deleteTournament(tournament.id), 'Đã xóa giải đấu.', {
      reloadList: true,
      reloadChild: false,
      after: () => { setSelectedTournamentId(null); refreshWallet().catch(() => {}) },
    })
  }

  // ---------- Tạo giải ----------
  // Môn mặc định: môn của giải gần nhất tại cơ sở, nếu không có thì môn đầu tiên.
  const defaultSportId = () => String(tournaments[0]?.categoryId || sports[0]?.id || '')
  const openCreateModal = () => {
    // Lần tải môn trước đó lỗi (vd server khởi động chậm) thì tải lại.
    if (!sports.length) setSportsToken((value) => value + 1)
    setForm(emptyForm(defaultSportId()))
    setScheduleConflicts([])
    setShowCreateModal(true)
  }
  // Danh sách môn về sau khi form đã mở: chọn sẵn môn mặc định.
  const selectedSportId = form.categoryId || defaultSportId()
  // Hình thức đăng ký theo số người mỗi đội môn cho phép (allowedTeamSizes, isTeamSport của BE). Đổi môn thì về lựa chọn đầu.
  const selectedSport = sports.find((sport) => String(sport.id) === String(selectedSportId))
  const registrationChoices = registrationOptions(selectedSport)
  const chosenRegistration = registrationChoices.find((option) => option.value === form.registration) || registrationChoices[0]
  // Thể thức trận của môn (GET /master-data/sports trả formats[]: chỉ thể thức đang dùng và hợp lệ, mặc định đứng đầu).
  // Môn đơn / đôi: giải đơn chỉ hiện thể thức 1 người / bên (hoặc không quy định), giải đôi chỉ hiện 2 người / bên (hoặc không quy định).
  const isRacketSport = isSinglesOrDoublesSport(selectedSport)
  const sportFormats = (selectedSport?.formats || []).filter((f) => {
    if (!isRacketSport || f.playersPerSide == null) return true
    return Number(f.playersPerSide) === (chosenRegistration.categoryType === 0 ? 1 : 2)
  })
  // Chọn sẵn thể thức đầu tiên; formats rỗng thì ẩn ô chọn, giải dùng luật mặc định của môn
  const sportFormat = sportFormats.find((f) => String(f.id) === String(form.sportFormatId)) || sportFormats[0] || null
  // Môn đồng đội: thể thức có số người mỗi bên thì minTeamSize = playersPerSide và khóa ô hình thức đăng ký (nhập lệch BE trả 400)
  const lockedTeamSize = selectedSport?.isTeamSport && sportFormat?.playersPerSide ? Number(sportFormat.playersPerSide) : null
  const registration = lockedTeamSize
    ? registrationChoices.find((option) => option.teamSize === lockedTeamSize)
      || { value: `1-${lockedTeamSize}`, categoryType: 1, teamSize: lockedTeamSize, label: `Đội ${lockedTeamSize} người`, hint: `Đăng ký theo đội, mỗi đội tối thiểu ${lockedTeamSize} thành viên (tính cả đội trưởng)` }
    : chosenRegistration
  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))
  const updatePrize = (prizeIndex, changes) => setField('prizes', form.prizes.map((prize, i) => (i === prizeIndex ? { ...prize, ...changes } : prize)))
  // Thể thức: BTC chưa chọn thì theo gợi ý từ số người tối đa.
  const createFormat = form.format || suggestFormat(form.maxParticipants)
  // Đủ / thiếu giờ sân (GET /tournaments/capacity-estimate, chỉ cảnh báo, không chặn gửi giải).
  // heldMinutes: tổng phút các ca của những sân đã tick (ô chọn sân báo ra); phút mỗi trận theo thể thức môn, môn không có thì BTC nhập.
  // Gọi API sau khi BTC ngừng sửa khoảng nửa giây (capacityParams chỉ đổi khi hết chờ)
  const heldMinutes = form.schedule.reduce((sum, row) => sum + (row.courtIds?.length ? Number(row.heldMinutes) || 0 : 0), 0)
  const [createMatchMinutesInput, setCreateMatchMinutesInput] = useState('')
  const createMatchMinutes = Number(sportFormat?.estimatedMatchMinutes) || Number(createMatchMinutesInput) || 0
  const createCompetitors = Number(form.maxParticipants)
  const capacityWanted = showCreateModal && heldMinutes > 0 && createMatchMinutes >= MATCH_MINUTES_MIN && createMatchMinutes <= MATCH_MINUTES_MAX
    && createCompetitors >= 2 && !formatError(createFormat, createCompetitors)
  const wantedKey = capacityWanted ? `${createCompetitors}|${createMatchMinutes}|${heldMinutes}|${createFormat}` : ''
  const [capacityParams, setCapacityParams] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setCapacityParams(wantedKey), 500)
    return () => clearTimeout(timer)
  }, [wantedKey])
  const capacityKey = `cap|${capacityParams}`
  const capacityLoad = useLoad(() => {
    const [competitors, matchMinutes, held, format] = capacityParams.split('|')
    return estimateCapacity({ competitors: Number(competitors), matchMinutes: Number(matchMinutes), heldMinutes: Number(held), format })
  }, capacityKey, !!capacityParams && capacityParams === wantedKey)
  const limits = dateLimits(form.startDate)
  // Lịch sân bắt buộc và ca giữ sân phải cách lúc gửi ≥ 96 giờ (BE), nên ngày bắt đầu sớm nhất là mốc đó
  // (kể cả chế độ test): giải 1 ngày vẫn chọn được sân, ngày kết thúc được trùng ngày bắt đầu
  const createMinStart = [limits.minStart, minScheduleDate()].sort().pop()
  // Đổi ngày bắt đầu: hạn đăng ký trống hoặc không còn đủ mốc hạn đăng ký thì tự điền đúng mốc trước ngày bắt đầu.
  const changeDate = (key, value) =>
    setForm((prev) => {
      const next = { ...prev, [key]: value }
      if (key === 'startDate' && value && (!prev.registrationDeadline || prev.registrationDeadline > defaultDeadline(value))) next.registrationDeadline = defaultDeadline(value)
      // Dòng lịch sân chưa có ngày hoặc trước ngày bắt đầu mới thì lấy ngày bắt đầu (ô chọn sân tải lại theo ngày)
      if (key === 'startDate' && value) next.schedule = prev.schedule.map((row) => (!row.date || row.date < value ? { ...row, date: value, courtIds: [] } : row))
      return next
    })
  // Lịch sân BTC yêu cầu: mỗi dòng 1 ngày + buổi + các sân con đã chọn. Theo id dòng vì ô chọn sân cập nhật sau khi tải xong
  const updateScheduleRow = (rowId, changes) =>
    setForm((prev) => ({ ...prev, schedule: prev.schedule.map((row) => (row.id === rowId ? { ...row, ...changes } : row)) }))
  const scheduleMinDate = [form.startDate, minScheduleDate()].filter(Boolean).sort().pop()
  // Lịch sân bắt buộc mà ngày có chọn sân phải cách lúc gửi ≥ 96 giờ: giải phải kéo dài tới ít nhất mốc đó,
  // nếu không ô ngày của lịch sân không còn ngày nào chọn được (min > max)
  const scheduleMaxDate = form.endDate || form.startDate
  const noScheduleDay = !!scheduleMaxDate && scheduleMaxDate < scheduleMinDate
  const showDateKey = (dateKey) => dateKey.split('-').reverse().join('/')
  const updateStaff = (staffId, changes) =>
    setForm((prev) => ({ ...prev, staffs: prev.staffs.map((staff) => (staff.id === staffId ? { ...staff, ...changes } : staff)) }))
  // Trọng tài / nhân sự điểm danh phải có tài khoản: tìm theo số điện thoại (GET /api/accounts/lookup), như panel quản lý giải
  const [lookingStaffId, setLookingStaffId] = useState('')
  const findStaffAccount = async (staff) => {
    setLookingStaffId(staff.id)
    try {
      const account = await lookupAccountByPhone(staff.phone)
      const accountId = account?.id || account?.accountId || account?.userId
      if (!accountId) throw new Error('Không tìm thấy tài khoản với số điện thoại này.')
      updateStaff(staff.id, { accountId: String(accountId), fullName: account.fullName || account.username || '' })
    } catch (error) {
      updateStaff(staff.id, { accountId: '', fullName: '' })
      showToast(error.message || 'Không tìm thấy tài khoản với số điện thoại này.', 'error')
    } finally {
      setLookingStaffId('')
    }
  }
  // Nhân sự điểm danh tối đa số sân × 2 (số sân = số sân nhiều nhất trong 1 buổi của lịch sân). Không có lịch sân thì để BE kiểm tra
  const maxCheckInStaff = Math.max(0, ...form.schedule.map((row) => row.courtIds?.length || 0)) * 2
  const handleCreateTournament = (event) => {
    event.preventDefault()
    if (!form.name.trim()) {
      showToast('Vui lòng nhập tên giải.', 'error')
      return
    }
    if (!(Number(form.maxParticipants) >= MIN_PARTICIPANTS)) {
      showToast(`Số người / đội tham gia tối đa phải từ ${MIN_PARTICIPANTS} trở lên.`, 'error')
      return
    }
    if (!selectedSportId) {
      showToast('Vui lòng chọn bộ môn.', 'error')
      return
    }
    if (isPlayer && !form.facilityId) {
      showToast('Vui lòng chọn cơ sở tổ chức giải.', 'error')
      return
    }
    if (form.purpose === 'DEVELOPMENT' && (form.tier || 'AMATEUR') === 'AMATEUR') {
      showToast('Mục đích "Phát triển chuyên môn" chỉ áp dụng cho giải từ Bán chuyên.', 'error')
      return
    }
    const dateError = validateTournamentDates(form)
      || (form.startDate && form.startDate < minScheduleDate() ? `Ngày bắt đầu sớm nhất là ${showDateKey(minScheduleDate())}: sân thi đấu phải được giữ trước ít nhất 96 giờ.` : '')
      || (TEST_RULES ? validateTestTimes(form) : '')
    if (dateError) {
      showToast(dateError, 'error')
      return
    }
    // Đủ số tối đa thì thể thức đã chọn phải sinh được sơ đồ (vòng tròn ≤ 8, vòng bảng ≥ 6)
    const createFormatError = formatError(createFormat, form.maxParticipants)
    if (createFormatError) {
      showToast(`${createFormatError} Đổi thể thức hoặc số người tối đa.`, 'error')
      return
    }
    // Người chơi và chủ sân đều bắt buộc chọn sân: ca được giữ ngay khi gửi
    const scheduleError = validateSchedule(form.schedule, form, undefined, { required: true })
    if (scheduleError) {
      showToast(scheduleError, 'error')
      return
    }
    const staffs = form.staffs.filter((staff) => staff.fullName.trim() || staff.phone.trim())
    if (staffs.some((staff) => staff.role === 'OTHER' && (!staff.fullName.trim() || !staff.phone.trim()))) {
      showToast('Nhân sự vai trò "Khác" cần họ tên và số điện thoại.', 'error')
      return
    }
    if (staffs.some((staff) => staff.role !== 'OTHER' && !staff.accountId)) {
      showToast('Trọng tài / nhân sự điểm danh phải có tài khoản: nhập số điện thoại rồi bấm "Tìm".', 'error')
      return
    }
    const checkInCount = staffs.filter((staff) => staff.role === 'CHECKIN').length
    if (maxCheckInStaff && checkInCount > maxCheckInStaff) {
      showToast(`Tối đa ${maxCheckInStaff} nhân sự điểm danh (số sân × 2).`, 'error')
      return
    }
    // Hồ sơ: bắt buộc Điều lệ; người chơi tổ chức (không phải chủ sân) bắt buộc Hợp đồng thuê sân
    const documentError = missingDocumentError(form.documents, { contractRequired: isPlayer })
    if (documentError) {
      showToast(documentError, 'error')
      return
    }
    // Môn đồng đội chưa có thể thức ghi số người: Ban tổ chức nhập số người ra sân mỗi đội
    const customTeamSize = Number(form.customTeamSize)
    if (registration.customTeamSize && (!Number.isInteger(customTeamSize) || customTeamSize < CUSTOM_TEAM_SIZE_MIN || customTeamSize > CUSTOM_TEAM_SIZE_MAX)) {
      showToast(`Nhập số người ra sân mỗi đội từ ${CUSTOM_TEAM_SIZE_MIN} đến ${CUSTOM_TEAM_SIZE_MAX}.`, 'error')
      return
    }
    if (form.tier && form.tier !== 'AMATEUR') {
      // Elo tối thiểu để trống thì so với mặc định của quy tắc, giống BE
      const tier = TIERS.find((item) => item.key === form.tier)
      const minRating = form.minRating === '' || form.minRating == null ? rules[tier?.ruleMinRating] : Number(form.minRating)
      if (form.maxRating !== '' && form.maxRating != null && minRating > Number(form.maxRating)) {
        showToast('Elo tối thiểu không được lớn hơn Elo tối đa.', 'error')
        return
      }
    }
    const payload = {
      facilityId: isPlayer ? form.facilityId : facilityId,
      categoryId: selectedSportId,
      name: form.name.trim(),
      // Chế độ test: gửi kèm giờ (ngày trơn BE hiểu là 00:00); ngày kết thúc lấy 23:59 để không trước giờ bắt đầu
      startDate: TEST_RULES ? dateTimeForApi(form.startDate, form.startTime) : form.startDate || null,
      endDate: TEST_RULES ? dateTimeForApi(form.endDate, '23:59') : form.endDate || null,
      registrationDeadline: deadlineForApi(form.registrationDeadline, form.deadlineTime),
      rules: form.rules?.trim() || null,
      tier: form.tier || 'AMATEUR',
      purpose: form.purpose || 'EXCHANGE',
      minRating: form.tier && form.tier !== 'AMATEUR' ? optionalInt(form.minRating) : null,
      maxRating: form.tier && form.tier !== 'AMATEUR' ? optionalInt(form.maxRating) : null,
      minRatedMatches: form.tier && form.tier !== 'AMATEUR' ? optionalInt(form.minRatedMatches) : null,
      // Thể thức chốt ngay lúc tạo; bước sinh sơ đồ không đổi được nữa
      defaultBracketFormat: createFormat,
      // Gửi documents thì BE tự điền rulesFileUrl / contractFileUrl từ ô RULES / CONTRACT
      documents: documentsPayload(form.documents),
      requestedSchedule: form.schedule.length
        ? form.schedule.map((row) => ({ date: row.date, session: row.session, courtIds: row.courtIds }))
        : null,
      // Thể thức thi đấu ở cấp giải (giải 1 tầng)
      categoryType: registration.categoryType,
      ...(registration.teamSize ? { minTeamSize: registration.teamSize } : {}),
      ...(registration.customTeamSize ? { minTeamSize: customTeamSize } : {}),
      // Thể thức trận (luật tính điểm, hiệp phụ, điểm danh...) của môn; không gửi thì giải dùng luật mặc định của môn
      ...(sportFormat ? { sportFormatId: sportFormat.id } : {}),
      maxParticipants: Number(form.maxParticipants),
      minParticipants: MIN_PARTICIPANTS,
      entryFee: parseAmount(form.entryFee),
      prizes: form.prizes
        .filter((prize) => prize.position.trim() && parseAmount(prize.rewardAmount) > 0)
        .map((prize) => ({ position: prize.position.trim(), rewardAmount: parseAmount(prize.rewardAmount) })),
      // Mỗi phần tử cùng dạng body POST /tournaments/{id}/staff
      staffs: staffs.length
        ? staffs.map((staff) => (staff.role === 'OTHER'
          ? { role: 'OTHER', fullName: staff.fullName.trim(), phone: staff.phone.trim() }
          : { role: staff.role, accountId: staff.accountId, fullName: staff.fullName, phone: staff.phone.trim() }))
        : null,
    }
    runAction(
      () => createTournament(payload),
      // Nhóm chốt 23/11: mọi giải chờ Admin duyệt. Báo theo approvalStatus BE trả về để không nói sai khi BE chưa đổi.
      (result) => (String(result?.approvalStatus || '').toUpperCase() === 'APPROVED'
        ? 'Đã tạo giải, giải đã công khai và mở đăng ký.'
        : form.schedule.length
          ? 'Đã giữ sân, chờ duyệt trong 24 giờ.'
          : 'Đã gửi giải, chờ Admin duyệt trước khi công khai và nhận đăng ký.'),
      {
        reloadList: true,
        reloadChild: false,
        after: () => { setShowCreateModal(false); setSelectedTournamentId(null) },
        // 409: có ca vừa bị đặt mất lúc gửi → hiện danh sách, tải lại tình trạng sân để BTC chọn lại
        onError: (error) => {
          if (error.status !== 409) return
          setScheduleConflicts(error.data?.data?.conflicts || [])
          setCourtReload((value) => value + 1)
        },
      },
    )
  }

  // Nhà vô địch: người thắng trận cuối cùng khi giải đã kết thúc
  const finalMatch = rounds.length ? rounds[rounds.length - 1].matches[0] : null
  const champion = childStatus === 'FINISHED' && finalMatch
    ? [finalMatch.a, finalMatch.b].find((side) => isMatchWinner(finalMatch, side))
    : null

  const panelStyle = {
    background: 'rgba(255, 255, 255, 0.94)',
    backdropFilter: 'blur(24px)',
    WebkitBackdropFilter: 'blur(24px)',
    borderRadius: '20px',
    border: '1px solid rgba(255, 255, 255, 0.9)',
    padding: '24px',
    boxShadow: '0 8px 32px rgba(15, 23, 42, 0.08)',
  }
  const inputStyle = { width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13.5px', boxSizing: 'border-box', background: '#FFFFFF' }
  const smallButton = (bg, color, border = 'none') => ({ padding: '6px 12px', borderRadius: '8px', border, background: bg, color, fontSize: '13px', fontWeight: 700, cursor: 'pointer', opacity: busy ? 0.6 : 1 })
  const badge = (status) => {
    const s = statusOf(status)
    return <span style={{ background: s.bg, color: s.color, fontSize: '13px', fontWeight: 600, padding: '3px 10px', borderRadius: '999px', whiteSpace: 'nowrap' }}>{s.label}</span>
  }
  const modalBackdrop = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }

  return (
    <div className={embedded ? '' : 'snx-page'}>

      {/* HEADER */}
      <div className="snx-page-header">
        {isPlayer ? (
          <div>
            <h2 className="snx-page-title" style={{ fontSize: 22 }}>Giải tôi tổ chức</h2>
            <p className="snx-page-subtitle snx-page-subtitle--keep">Bạn làm Ban tổ chức: tạo giải tại một cơ sở, chờ Admin duyệt, rồi quản lý người tham gia, nhánh đấu, tỉ số và trọng tài. Lệ phí về ví của bạn khi giải kết thúc.</p>
          </div>
        ) : (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
            <span className="snx-page-eyebrow">
              Kinh doanh
            </span>
            <span style={{ fontSize: '13px', color: '#1E293B', fontWeight: 700 }}>{facility?.name || ''}</span>
          </div>
          <h1 className="snx-page-title">Giải đấu</h1>
          <p className="snx-page-subtitle">
            Tạo giải, quản lý người tham gia, bốc thăm ghép đôi, chốt nhánh loại trực tiếp và nhập tỉ số từng trận.
          </p>
        </div>
        )}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <Link to="/festivals" className="snx-btn snx-btn--secondary">
          <span className="material-symbols-outlined" style={{ fontSize: '22px' }}>festival</span>
          Ngày hội đa môn
        </Link>
        <button
          onClick={openCreateModal}
          disabled={isPlayer ? !!organizerBlock : ownerLocked || !facilityId || facility?.approvalStatus !== 'APPROVED'}
          title={isPlayer ? organizerBlock || undefined : ownerLocked ? 'Tài khoản đang bị Quản trị viên khóa, cơ sở tạm ngừng nhận giải đấu mới' : facility && facility.approvalStatus !== 'APPROVED' ? 'Cơ sở chưa được duyệt, chưa thể tạo giải' : undefined}
          className="snx-btn snx-btn--primary"
        >
          <span className="material-symbols-outlined" style={{ fontSize: '22px' }}>add_circle</span>
          Tạo giải đấu mới
        </button>
        </div>
      </div>
      {/* Người chơi tổ chức giải: chặn trước khi mở form (BE cũng tự chặn) */}
      {isPlayer && organizerBlock && (
        <div className="snx-alert snx-alert--info" role="status" style={{ marginBottom: 16 }}>
          <span className="material-symbols-outlined">shield</span>
          <span>
            {fairPlayBlock && <>{fairPlayBlock} Điểm tăng khi bạn thi đấu đúng hẹn và được người chơi khác đánh giá tốt. </>}
            {kycBlock && <>{kycBlock} {kycStatus !== 'PENDING' && <Link to="/profile?verify=1">Xác minh ngay</Link>} </>}
            Các giải bạn đã tạo vẫn quản lý bình thường.
          </span>
        </div>
      )}

      {!isPlayer && !layoutLoading && !facilityId && <div style={{ marginBottom: 24 }}><NoFacilityState what="tổ chức giải đấu" /></div>}
      {facility && facility.approvalStatus !== 'APPROVED' && <div className="snx-alert snx-alert--info" style={{ marginBottom: 16 }}>Cơ sở {facility.name} chưa được Admin duyệt nên chưa tạo được giải.</div>}

      {/* Chủ sân: BTC giải ở cơ sở khác xin thuê thêm ca tại cơ sở của mình */}
      {!isPlayer && <FacilityRequestsInbox key={searchParams.get('facilityRequests') ? 'focus' : 'list'} focus={!!searchParams.get('facilityRequests')} onChanged={() => setListToken((value) => value + 1)} />}

      {/* DANH SÁCH GIẢI CỦA CƠ SỞ */}
      <div style={{ ...panelStyle, marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#0F172A' }}>{isPlayer ? 'Giải tôi tạo' : facilityScope ? 'Giải người khác tổ chức tại cơ sở' : 'Giải đấu của cơ sở'} ({tournaments.length})</h3>
          {!isPlayer && (
            <div style={{ display: 'flex', gap: '6px' }}>
              {[['mine', 'Tôi tổ chức'], ['facility', 'Giải tại sân của tôi']].map(([key, label]) => (
                <button key={key} type="button" onClick={() => { setScope(key); setSelectedTournamentId(null); setListFilter('ALL') }}
                  style={smallButton(scope === key ? '#1D4ED8' : '#FFFFFF', scope === key ? '#FFFFFF' : '#1D4ED8', '1px solid #BFDBFE')}>{label}</button>
              ))}
            </div>
          )}
        </div>
        {tournamentsLoad.error ? (
          <div style={{ color: '#B91C1C', fontWeight: 700 }}>{tournamentsLoad.error}</div>
        ) : !tournamentsLoad.data ? (
          <div style={{ color: '#475569', fontWeight: 600 }}>Đang tải danh sách giải...</div>
        ) : tournaments.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#475569', fontWeight: 600 }}>{facilityScope ? 'Chưa có giải nào do người khác tổ chức tại cơ sở này.' : `${isPlayer ? 'Bạn chưa tạo giải nào' : 'Cơ sở chưa có giải đấu nào'}. Bấm "Tạo giải đấu mới" để bắt đầu.`}</div>
        ) : (
          <>
            {/* Lọc theo trạng thái */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px' }}>
              {[{ key: 'ALL', label: 'Tất cả' }, ...LIST_GROUPS].map((group) => {
                const count = group.key === 'ALL' ? tournaments.length : tournaments.filter((item) => listGroupOf(item) === group.key).length
                const on = activeFilter === group.key
                return (
                  <button key={group.key} type="button" onClick={() => setListFilter(group.key)} disabled={!count && group.key !== 'ALL'}
                    style={{ padding: '6px 12px', borderRadius: '999px', fontSize: '13px', fontWeight: 700, cursor: count ? 'pointer' : 'default', border: on ? '1px solid #15803D' : '1px solid #E2E8F0', background: on ? '#15803D' : '#FFFFFF', color: on ? '#FFFFFF' : count ? '#334155' : '#CBD5E1' }}>
                    {group.label} ({count})
                  </button>
                )
              })}
            </div>
            {(activeFilter === 'ALL' ? LIST_GROUPS : LIST_GROUPS.filter((group) => group.key === listFilter)).map((group) => {
              const items = tournaments.filter((item) => listGroupOf(item) === group.key)
              if (!items.length) return null
              return (
                <div key={group.key} style={{ marginBottom: '14px' }}>
                  {activeFilter === 'ALL' && <div style={{ fontSize: '13px', fontWeight: 700, color: '#475569', marginBottom: '8px' }}>{group.label} ({items.length})</div>}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: '12px' }}>
                    {items.map((item) => {
                      const active = item.id === tournament?.id
                      const done = group.key === 'FINISHED' || group.key === 'CANCELLED'
                      const approval = APPROVAL[String(item.approvalStatus || '').toUpperCase()]
                      return (
                        <button
                          key={item.id}
                          onClick={() => { setSelectedTournamentId(item.id) }}
                          style={{
                            textAlign: 'left',
                            padding: '12px 14px',
                            borderRadius: '12px',
                            border: active ? '2px solid #D97706' : '1px solid #E2E8F0',
                            background: active ? '#FFFBEB' : done ? '#F8FAFC' : '#FFFFFF',
                            opacity: done && !active ? 0.75 : 1,
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                            <span style={{ fontSize: '13px', fontWeight: 600, color: '#B45309' }}>{item.categoryName || 'Giải đấu'}</span>
                            {approval
                              ? <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '13px', fontWeight: 700, background: approval.bg, color: approval.color }}>{approval.label}</span>
                              : badge(item.status)}
                          </div>
                          <div style={{ fontSize: '14.5px', fontWeight: 600, color: '#0F172A' }}>{item.name}</div>
                          <div style={{ fontSize: '13px', color: '#475569', fontWeight: 600, marginTop: '4px' }}>
                            {[item.startDate && `${shortDate(item.startDate)}${item.endDate ? ` – ${shortDate(item.endDate)}` : ''}`, `${item.totalParticipants ?? 0}${item.maxParticipants ? `/${item.maxParticipants}` : ''} ${isTeamRegistration(item.categoryType) ? 'đội' : 'người'}`, registrationLabel(item)].filter(Boolean).join(' • ')}
                          </div>
                          {/* Giải người ngoài tại cơ sở của tôi: tiền thuê sân đã nhận (đã trừ phí) / đang tạm giữ */}
                          {facilityScope && (item.courtRentEarned != null || item.courtRentHeld != null) && (
                            <div style={{ fontSize: '13px', color: '#15803D', fontWeight: 600, marginTop: '4px' }}>
                              Tiền thuê sân: đã nhận {Number(item.courtRentEarned || 0).toLocaleString('vi-VN')} • đang giữ {Number(item.courtRentHeld || 0).toLocaleString('vi-VN')} Điểm
                            </div>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </>
        )}
      </div>

      {tournament && (
        <>
          {/* THÔNG TIN GIẢI & BẢNG ĐẤU */}
          <div style={{ ...panelStyle, marginBottom: '24px' }}>
            {tournament.imageUrl && <img src={tournament.imageUrl} alt={`Ảnh bìa giải ${tournament.name}`} style={{ display: 'block', width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: '12px', marginBottom: '16px' }} />}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '16px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#0F172A' }}>{tournament.name}</h2>
                  {badge(tournament.status)}
                </div>
                <div style={{ fontSize: '13px', color: '#475569', fontWeight: 600 }}>
                  {[tournament.categoryName, tournament.facilityName, TIER_LABEL[String(tournament.tier || '').toUpperCase()]].filter(Boolean).join(' • ')}
                </div>
                {!canManage && (
                  <div style={{ marginTop: '8px', padding: '8px 12px', borderRadius: '8px', background: '#EFF6FF', color: '#1E40AF', fontSize: '13px', fontWeight: 600 }}>
                    Giải do {tournament.organizerName || 'người khác'} tổ chức tại cơ sở của bạn: bạn xem lịch và giữ khung giờ sân cho giải ở phần bên dưới.
                  </div>
                )}
                {isInternal && (
                  <div style={{ marginTop: '8px', padding: '8px 12px', borderRadius: '8px', background: '#EFF6FF', color: '#1E40AF', fontSize: '13px', fontWeight: 600 }}>
                    Giải nội bộ: không hiện công khai, người chơi chỉ tham gia qua lời mời của Ban tổ chức.
                  </div>
                )}
                {isPendingApproval(tournament.approvalStatus) && (
                  <div style={{ marginTop: '8px', padding: '8px 12px', borderRadius: '8px', background: '#FEF3C7', color: '#92400E', fontSize: '13px', fontWeight: 600 }}>
                    Giải đang chờ Admin duyệt: chưa hiện công khai và chưa nhận đăng ký.
                  </div>
                )}
                {String(tournament.approvalStatus || '').toUpperCase() === 'REJECTED' && (
                  <div style={{ marginTop: '8px', padding: '8px 12px', borderRadius: '8px', background: '#FEE2E2', color: '#991B1B', fontSize: '13px', fontWeight: 600 }}>
                    Admin đã từ chối giải{tournament.approvalNote ? `: ${tournament.approvalNote}` : '.'}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                {canManage && !['CANCELLED', 'FINISHED'].includes(String(tournament.status).toUpperCase()) && (
                  canOrganizerCancel(tournament.registrationDeadline)
                    ? <button onClick={() => setShowCancelModal(true)} disabled={busy} style={smallButton('#FFF7ED', '#C2410C', '1px solid #FED7AA')}>Hủy giải</button>
                    : <button disabled title="Ban tổ chức chỉ được hủy giải tới 24 giờ trước hạn đăng ký. Hết hạn đăng ký mà thiếu người thì chọn Hủy trong mục quyết định thiếu người." style={{ ...smallButton('#F8FAFC', '#94A3B8', '1px solid #E2E8F0'), cursor: 'not-allowed' }}>Hủy giải (đã khóa)</button>
                )}
                {canManage && (String(tournament.status).toUpperCase() === 'CANCELLED' || tournament.totalParticipants === 0) && (
                  <button onClick={handleDeleteTournament} disabled={busy} style={smallButton('#FEE2E2', '#B91C1C')}>Xóa giải</button>
                )}
              </div>
            </div>

            {child && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginTop: '16px', padding: '12px 16px', borderRadius: '12px', background: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '13px', color: '#1E293B', fontWeight: 600 }}>
                <span>{registrationLabel(child) || child.categoryTypeName} • {child.registeredCount ?? child.currentParticipants ?? child.totalParticipants ?? 0}/{child.maxParticipants} • Lệ phí {formatVND(child.entryFee)}</span>
                {child.registrationGuide && <span>{child.registrationGuide}</span>}
                <span>
                  Giải thưởng (BTC trao ngoài hệ thống):{' '}
                  {child.prizes?.length ? child.prizes.map((prize) => `${prize.position} ${formatVND(prize.rewardAmount)}`).join(' • ') : 'Không có'}
                  {child.prizes?.length > 0 && ` (tổng ${formatVND(prizeTotal(child.prizes))})`}
                </span>
                {lockedFormat && <span>Thể thức: {FORMAT_LABEL[lockedFormat]}</span>}
                {tournamentDocuments(detail).map((doc) => <a key={doc.url} href={doc.url} target="_blank" rel="noreferrer" style={{ color: '#1D4ED8' }}>{doc.label}{doc.fileName ? `: ${doc.fileName}` : ''}</a>)}
              </div>
            )}
            <SportFormatInfo sportFormat={detail?.sportFormat} style={{ marginTop: 12 }} />
            {/* Lịch sân BTC yêu cầu: chủ sân dựa vào đây để giữ khung giờ sân cho giải */}
            {detail?.requestedSchedule?.length > 0 && (
              <div style={{ marginTop: '10px', fontSize: '13px', color: '#334155', fontWeight: 600 }}>
                Lịch sân yêu cầu:{' '}
                {detail.requestedSchedule.map((row) => `${String(row.date).split('-').reverse().join('/')} ${row.startTime && row.endTime ? `${row.startTime}–${row.endTime}` : SESSIONS[row.session] || row.session} (${row.courtCount} sân)`).join(' • ')}
              </div>
            )}
            {child && canManage && childStatus === 'OPEN' && entries.length === 0 && (
              <form onSubmit={handleSaveFee} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#1E293B' }}>Sửa lệ phí (chưa có ai đăng ký):</span>
                <input inputMode="numeric" value={feeInput} onChange={(event) => setFeeInput(formatAmountInput(event.target.value))} placeholder={formatVND(child.entryFee)} style={{ ...inputStyle, width: '160px' }} />
                <button type="submit" disabled={busy || feeInput === ''} style={smallButton('#1D4ED8', '#FFFFFF')}>Lưu lệ phí</button>
              </form>
            )}
          </div>

          {child && champion && (
            <div style={{ borderRadius: '20px', padding: '22px 28px', marginBottom: '24px', background: 'linear-gradient(135deg, #F59E0B 0%, #B45309 100%)', color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 10px 30px rgba(180, 83, 9, 0.3)' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '48px' }}>emoji_events</span>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 700, opacity: 0.9 }}>Nhà vô địch {child.name}</div>
                <div style={{ fontSize: '24px', fontWeight: 700 }}>{champion.name}</div>
              </div>
            </div>
          )}

          {/* TAB QUẢN LÝ GIẢI: giải người khác tổ chức tại sân mình chỉ có Lịch và sân, Báo cáo */}
          {panels.length > 1 && (
            <div className="snx-tabs" role="tablist" aria-label="Mục quản lý giải" style={{ marginBottom: '16px' }}>
              {panels.map((item) => (
                <button key={item.key} type="button" role="tab" aria-selected={panel === item.key} className={`snx-tab ${panel === item.key ? 'active' : ''}`} onClick={() => setParam('panel', item.key === panels[0].key ? null : item.key)}>
                  <span className="material-symbols-outlined">{item.icon}</span>{item.label}
                  {item.key === 'incidents' && openIncidents > 0 && <span className="snx-badge snx-badge--red" style={{ marginLeft: 6 }} aria-label={`${openIncidents} sự cố đang mở`}>{openIncidents}</span>}
                </button>
              ))}
            </div>
          )}
          {panel === 'dispatch' ? (
            <AutoRunBoard
              key={tournament.id}
              tournamentId={tournament.id}
              // Vòng bảng + loại trực tiếp chưa sinh vòng loại: giờ xong dự kiến chưa tính phần đó
              groupStagePending={bracketFormat === 'GROUP_KNOCKOUT' && hasGroupStage && rounds.every((round) => round.stage === 'GROUP')}
              highlightMatchId={searchParams.get('matchId') || ''}
              onEnterScore={openScoreById}
              onCourtsChanged={refreshIncidents}
              onChanged={() => { setListToken((value) => value + 1); setChildToken((value) => value + 1) }}
            />
          ) : (
            <TournamentManagePanel
              tournament={tournament}
              child={child}
              rounds={rounds}
              facilityId={isPlayer ? tournament.facilityId : facilityId}
              mode={mode}
              courtOnly={!canManage}
              panel={panel}
              incidents={incidents}
              onIncidentsRefresh={refreshIncidents}
              onEnterScore={openScoreById}
              onOpenPanel={(key) => setParam('panel', key === panels[0].key ? null : key)}
              highlightMatchId={searchParams.get('matchId') || ''}
              suggestedMatchMinutes={detail?.sportFormat?.estimatedMatchMinutes}
              onChanged={() => { setListToken((value) => value + 1); setChildToken((value) => value + 1) }}
            />
          )}

          {/* SƠ ĐỒ NHÁNH ĐẤU */}
          {panel === 'overview' && child && canManage && (
            <div style={{ ...panelStyle, minWidth: 0, marginBottom: '24px' }}>
              <h3 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: 600, color: '#0F172A' }}>Sơ đồ nhánh đấu</h3>
              <p style={{ margin: '0 0 14px 0', fontSize: '13px', color: '#475569', fontWeight: 600 }}>
                {childStatus === 'IN_PROGRESS' ? 'Bấm vào trận đã đủ 2 đấu thủ để nhập tỉ số.' : childStatus === 'OPEN' ? 'Sơ đồ được sinh khi chốt danh sách.' : ''}
              </p>
              {bracketLoad.error ? (
                <div style={{ color: '#B91C1C', fontWeight: 700 }}>{bracketLoad.error}</div>
              ) : rounds.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#475569', fontWeight: 600, border: '1px dashed #CBD5E1', borderRadius: '12px' }}>
                  {bracketLoad.loading ? 'Đang tải...' : 'Chưa có sơ đồ nhánh đấu.'}
                </div>
              ) : (
                <BracketBoard
                  rounds={rounds}
                  standings={standings}
                  sportName={tournament?.categoryName}
                  cardProps={(match) => ({
                    // Trận đã đủ 2 đấu thủ khi giải đang đấu: bấm để nhập tỉ số
                    onClick: childStatus === 'IN_PROGRESS' && match.a.name && match.b.name ? openScoreModal : undefined,
                    renderSideExtra: (info) => childStatus === 'IN_PROGRESS' && gateOf(match)?.absent.includes(info) && (
                      canManage ? (
                        <button
                          type="button"
                          disabled={busy}
                          title="Điểm danh bên này cho trận này"
                          onClick={(event) => { event.stopPropagation(); handleCheckInSide(match, info) }}
                          style={{ flexShrink: 0, fontSize: '13px', fontWeight: 600, color: '#B45309', background: '#FEF3C7', border: '1px solid #FDE68A', borderRadius: '8px', padding: '0 6px', cursor: 'pointer' }}
                        >
                          Điểm danh
                        </button>
                      ) : <span style={{ flexShrink: 0, fontSize: '13px', fontWeight: 600, color: '#B45309' }}>chưa điểm danh</span>
                    ),
                  })}
                />
              )}
            </div>
          )}
          {panel === 'overview' && child && canManage && (
            <div style={{ marginBottom: '24px' }}>
              {/* NGƯỜI THAM GIA */}
              <div style={panelStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#0F172A' }}>
                    {isTeamCategory ? 'Đội' : 'Vận động viên'} Tham Gia ({entries.length}/{child.maxParticipants})
                  </h3>
                  {childStatus === 'OPEN' && (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {child.categoryType === 'RANDOM_DOUBLES' && (
                        <button onClick={handleRandomPairing} disabled={busy} style={smallButton('#EFF6FF', '#1D4ED8', '1px solid #BFDBFE')}>Bốc thăm ghép đôi</button>
                      )}
                      <select value={bracketFormat} disabled={!!lockedFormat} title={lockedFormat ? 'Thể thức đã chốt khi tạo giải' : undefined} onChange={(event) => setBracketChoice({ childId, format: event.target.value })} aria-label="Thể thức thi đấu" style={{ ...inputStyle, width: 'auto', padding: '6px 8px', fontSize: '13px' }}>
                        {BRACKET_FORMATS.map((f) => <option key={f.key} value={f.key}>{f.label}{!lockedFormat && f.key === suggestFormat(entries.length) ? ' (gợi ý)' : ''}</option>)}
                      </select>
                      {seeds && (
                        <select value={seeding} onChange={(event) => setSeedingChoice({ childId, value: event.target.value })} aria-label="Cách xếp" title="Cách xếp đấu thủ vào sơ đồ" style={{ ...inputStyle, width: 'auto', padding: '6px 8px', fontSize: '13px' }}>
                          {Object.entries(SEEDING_LABEL).map(([key, label]) => <option key={key} value={key}>{label}{key === String(seeds.defaultSeeding).toUpperCase() ? ' (mặc định)' : ''}</option>)}
                        </select>
                      )}
                      <button onClick={handleGenerateBracket} disabled={busy || entries.length < 2 || !!bracketError} style={smallButton('#D97706', '#FFFFFF')}>Chốt danh sách & sinh nhánh</button>
                    </div>
                  )}
                </div>
                {childStatus === 'OPEN' && entries.length >= 2 && (
                  <div style={{ fontSize: '13px', color: '#475569', marginBottom: '12px' }}>
                    {FORMAT_LABEL[bracketFormat]}{lockedFormat ? ' (đã chốt khi tạo giải)' : ''} với {entries.length} {isTeamCategory ? 'đội' : 'đấu thủ'}: khoảng {estimateMatches(bracketFormat, entries.length)} trận.
                    {bracketError
                      ? <div style={{ color: '#B91C1C', fontWeight: 600, marginTop: '4px' }}>{bracketError}{lockedFormat ? ' Thể thức đã chốt nên chưa sinh được sơ đồ: chờ thêm người đăng ký hoặc chọn hủy khi hết hạn.' : ''}</div>
                      : bracketWarning && <div style={{ color: '#B45309', fontWeight: 600, marginTop: '4px' }}>{bracketWarning}</div>}
                  </div>
                )}
                {seedsLoad.error && seedsEnabled && <div style={{ color: '#B91C1C', fontSize: '13px', marginBottom: '10px' }}>Không tải được hạt giống: {seedsLoad.error}</div>}
                {seeds && seeding === 'MANUAL' && <SeedEditor key={childId} tournamentId={childId} seeds={seeds} onSaved={() => setSeedsToken((value) => value + 1)} />}
                {seeds && seeding === 'MANUAL' && !(seeds.competitors || []).some((c) => c.seed != null) && (
                  <div style={{ color: '#B45309', fontSize: '13px', fontWeight: 600, marginBottom: '10px' }}>Chưa lưu hạt giống nào: chọn và bấm "Lưu hạt giống" trước khi chốt danh sách.</div>
                )}
                {/* Biên bản bốc thăm: trước khi bốc có mã công bố, bốc xong công khai chuỗi bí mật để ai cũng tự kiểm tra */}
                {['OPEN', 'IN_PROGRESS', 'FINISHED'].includes(childStatus) && (
                  <div style={{ fontSize: '13px', marginBottom: '12px' }}>
                    <Link to={`/draw/${childId}`} target="_blank" rel="noreferrer" style={{ color: '#1D4ED8', fontWeight: 600 }}>Xem biên bản bốc thăm</Link>
                    <span style={{ color: '#64748B' }}> · {childStatus === 'OPEN' ? 'mã bốc thăm được công bố trước, bốc xong ai cũng tự kiểm tra được.' : 'kèm nút tự kiểm tra kết quả.'}</span>
                  </div>
                )}

                {childStatus === 'OPEN' && isInternal && (
                  <>
                    <form onSubmit={handleAddParticipant} style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                      <input
                        value={newParticipant}
                        onChange={(event) => setNewParticipant(event.target.value)}
                        placeholder={isTeamCategory ? 'Nhập mã đội (teamId) để mời' : 'Nhập số điện thoại VĐV để mời'}
                        style={inputStyle}
                      />
                      <button type="submit" disabled={busy || !newParticipant.trim()} style={{ ...smallButton('#10B981', '#FFFFFF'), whiteSpace: 'nowrap' }}>+ Mời</button>
                    </form>
                    {invitations.length > 0 && (
                      <div style={{ marginBottom: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: '#475569' }}>Lời mời đã gửi ({invitations.length})</div>
                        {invitations.map((invitation) => (
                          <div key={invitation.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 10px', borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '13px' }}>
                            <span style={{ flex: 1, fontWeight: 600, color: '#0F172A' }}>{invitation.teamName ? `${invitation.teamName} (${invitation.inviteeName})` : invitation.inviteeName}</span>
                            <span style={{ color: '#475569' }}>{INVITATION_STATUS[invitation.status] || invitation.status}</span>
                            {invitation.status === 'PENDING' && (
                              <button type="button" onClick={() => handleCancelInvitation(invitation)} disabled={busy} style={smallButton('#FEE2E2', '#B91C1C')}>Thu hồi</button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
                {childStatus === 'OPEN' && !isInternal && (
                  <div style={{ marginBottom: '14px', fontSize: '13px', color: '#475569', fontWeight: 600 }}>
                    Giải công khai: người chơi tự đăng ký. Muốn mời người, hãy tạo giải với mục đích "Nội bộ".
                  </div>
                )}

                {participantsLoad.error ? (
                  <div style={{ color: '#B91C1C', fontWeight: 700 }}>{participantsLoad.error}</div>
                ) : participantsLoad.loading && entries.length === 0 ? (
                  <div style={{ color: '#475569', fontWeight: 600 }}>Đang tải...</div>
                ) : entries.length === 0 ? (
                  <div style={{ padding: '18px', textAlign: 'center', color: '#475569', fontWeight: 600 }}>Chưa có người đăng ký.</div>
                ) : (
                  <>
                  {childStatus !== 'CANCELLED' && childStatus !== 'FINISHED' && (
                    <div style={{ marginBottom: '10px' }}>
                      <TournamentQrCheckIn onPreview={handlePreviewCode} onSubmit={handleCheckInByCode} disabled={busy} />
                    </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '460px', overflowY: 'auto' }}>
                    {entries.map((participant) => (
                      <div key={participant.participantId} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '12px', border: '1px solid #E2E8F0', background: participant.isCheckedIn ? '#F0FDF4' : '#FFFFFF' }}>
                        {participant.avatarUrl ? (
                          <img src={participant.avatarUrl} alt="" style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, color: '#475569' }}>
                            {(participant.teamName || participant.fullName || '?').charAt(0)}
                          </div>
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>
                            {/* VĐV cá nhân: bấm tên mở hồ sơ Elo các môn */}
                            {!participant.teamName && participant.userId
                              ? <Link to={`/athletes/${participant.userId}`} target="_blank" rel="noreferrer" style={{ color: 'inherit' }}>{participant.fullName}</Link>
                              : participant.teamName || participant.fullName}
                            {/* Đã sinh sơ đồ: thẻ thành tích của VĐV (giải đội: từng thành viên có thẻ riêng) */}
                            {!participant.teamName && participant.userId && ['IN_PROGRESS', 'FINISHED'].includes(childStatus) && (
                              <Link to={`/tournaments/${childId}/athletes/${participant.userId}`} target="_blank" rel="noreferrer" style={{ marginLeft: 8, fontSize: '13px', fontWeight: 600, color: '#1D4ED8' }}>Thẻ thành tích</Link>
                            )}
                          </div>
                          <div style={{ fontSize: '13px', color: '#475569', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {participant.teamName
                              ? participant.teamMembers?.map((member) => member.fullName).join(', ')
                              : `@${participant.username || ''}`}
                            {' • '}
                            {participant.paymentStatus === 'PAID' ? 'Đã đóng lệ phí' : participant.paymentStatus}
                          </div>
                        </div>
                        {participant.isCheckedIn ? (
                          <span style={{ fontSize: '13px', fontWeight: 600, color: '#15803D' }} title="Đã điểm danh trận sắp đá của người này">Đã điểm danh trận hiện tại</span>
                        ) : (
                          childStatus !== 'CANCELLED' && childStatus !== 'FINISHED' && (
                            <button onClick={() => handleCheckIn(participant)} disabled={busy} style={smallButton('#F0FDF4', '#15803D', '1px solid #BBF7D0')}>Điểm danh</button>
                          )
                        )}
                        {childStatus === 'OPEN' && (
                          <button onClick={() => handleRemoveParticipant(participant)} disabled={busy} title="Xóa khỏi giải" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', display: 'flex' }}>
                            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>delete</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  </>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* MODAL: NHẬP TỈ SỐ */}
      {scoreMatch && (
        <div style={modalBackdrop}>
          <form onSubmit={handleSaveScore} style={{ background: '#FFFFFF', borderRadius: '20px', maxWidth: '460px', width: '100%', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#0F172A' }}>Nhập tỉ số trận đấu</h3>
              <button type="button" onClick={() => setScoreMatch(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p style={{ margin: '0 0 12px 0', fontSize: '13px', color: '#475569', fontWeight: 600 }}>
              Nhập điểm từng hiệp. Hệ thống tự kiểm tra luật điểm của môn {tournament?.categoryName} và tự xác định người thắng. Elo cập nhật sau khi hết hạn khiếu nại (15 – 20 phút).
            </p>
            {scoreMatch.scoreReports?.length > 0 && (
              <div style={{ marginBottom: '12px', padding: '10px 12px', borderRadius: '8px', background: '#FFFBEB', border: '1px solid #FDE68A', fontSize: '13px', color: '#0F172A' }}>
                <div style={{ fontWeight: 700, marginBottom: '6px' }}>Tỉ số hai bên đã báo (bấm để điền sẵn)</div>
                {scoreMatch.scoreReports.map((report) => {
                  const sender = String(report.participantId) === String(scoreMatch.a.id) ? scoreMatch.a.name : String(report.participantId) === String(scoreMatch.b.id) ? scoreMatch.b.name : 'Một bên'
                  const sets = (report.scores || []).map((s) => (s.isTiebreak || s.setNumber === 99 ? `luân lưu ${s.scoreP1}-${s.scoreP2}` : `${s.scoreP1}-${s.scoreP2}`)).join(', ')
                  const state = { PENDING: 'chờ đối thủ xác nhận', EXPIRED: 'đối thủ không trả lời', DISPUTED: 'bị phản đối' }[String(report.status).toUpperCase()] || ''
                  return (
                    <button key={report.id} type="button" onClick={() => applyScoreReport(report)}
                      style={{ display: 'block', width: '100%', textAlign: 'left', marginTop: '4px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #FDE68A', background: '#FFFFFF', cursor: 'pointer', fontSize: '13px' }}>
                      <strong>{sender}</strong>: {sets || '—'}{state && <span style={{ color: '#B45309' }}> · {state}</span>}
                      {report.disputeReason && <div style={{ color: '#475569', marginTop: '2px' }}>Lý do phản đối: {report.disputeReason}</div>}
                    </button>
                  )
                })}
              </div>
            )}
            {scoreGateMode !== 'OK' && (
              <div style={{ marginBottom: '12px', padding: '10px 12px', borderRadius: '8px', background: scoreGateMode === 'BLOCKED' ? '#FEF2F2' : '#FFFBEB', color: scoreGateMode === 'BLOCKED' ? '#B91C1C' : '#B45309', fontSize: '13px', fontWeight: 600 }}>
                {scoreGate.message} Điểm danh ở danh sách vận động viên tham gia.
              </div>
            )}
            <select value={scoreResultType} onChange={(event) => setScoreResultType(event.target.value)} disabled={scoreGateMode !== 'OK'} aria-label="Kiểu kết quả" style={{ ...inputStyle, marginBottom: '12px' }}>
              {RESULT_TYPES.map((type) => <option key={type.key} value={type.key}>{type.label}</option>)}
            </select>
            {scoreResultType !== 'NORMAL' && scoreGateMode !== 'BLOCKED' && (
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                {(scoreGateMode === 'WALKOVER_ONLY' ? scoreGate.present : [scoreMatch.a, scoreMatch.b]).map((side) => (
                  <button key={side.id} type="button" onClick={() => setScoreWinnerId(side.id)}
                    style={{ flex: 1, padding: '8px', borderRadius: '8px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', border: scoreWinnerId === side.id ? '2px solid #15803D' : '1px solid #CBD5E1', background: scoreWinnerId === side.id ? '#DCFCE7' : '#FFFFFF', color: '#0F172A' }}>
                    {side.name} thắng
                  </button>
                ))}
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '70px 1fr 1fr 32px', gap: '8px', alignItems: 'center', marginBottom: '8px', fontSize: '13px', fontWeight: 600, color: '#0F172A' }}>
              <span />
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{scoreMatch.a.name}</span>
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{scoreMatch.b.name}</span>
              <span />
            </div>
            {scoreResultType !== 'WALKOVER' && scoreRows.map((set, index) => {
              const item = scoreFormat?.items[index]
              const locked = item?.locked === true
              return (
                <div key={index} style={{ display: 'grid', gridTemplateColumns: '70px 1fr 1fr 32px', gap: '8px', alignItems: 'center', marginBottom: '8px', opacity: locked ? 0.5 : 1 }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#475569' }}>{item?.label || `Hiệp ${index + 1}`}</span>
                  {['a', 'b'].map((side) => (
                    <input
                      key={side}
                      inputMode="numeric"
                      maxLength={3}
                      disabled={locked}
                      aria-label={`${item?.label || `Hiệp ${index + 1}`} ${side === 'a' ? scoreMatch.a.name : scoreMatch.b.name}`}
                      value={set[side]}
                      onChange={(event) => setScoreCell(index, side, event.target.value)}
                      style={{ ...inputStyle, textAlign: 'center', fontWeight: 600, fontSize: '15px' }}
                    />
                  ))}
                  {(scoreFormat ? item?.removable : scoreSets.length > 1) ? (
                    <button type="button" aria-label="Xóa" onClick={() => setScoreSets(scoreRows.filter((_, i) => i !== index))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', display: 'flex' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>close</span>
                    </button>
                  ) : <span />}
                </div>
              )
            })}
            {scoreResultType !== 'WALKOVER' && scoreFormat?.items.some((i) => i.locked) && (
              <div style={{ marginBottom: '12px', fontSize: '13px', color: '#475569', fontWeight: 600 }}>Đã có bên thắng đủ số ván, các ván còn lại không cần nhập.</div>
            )}
            {scoreResultType !== 'WALKOVER' && (scoreFormat ? scoreFormat.canAddExtra : scoreSets.length < 5) && (
              <button type="button" onClick={() => setScoreSets([...scoreRows, { a: '', b: '' }])} style={{ ...smallButton('#FFFFFF', '#334155', '1px dashed #CBD5E1'), marginBottom: '18px' }}>
                {scoreFormat ? '+ Thêm hiệp phụ' : '+ Thêm hiệp'}
              </button>
            )}
            {needsTiebreak && (
              <div style={{ display: 'grid', gridTemplateColumns: '70px 1fr 1fr 32px', gap: '8px', alignItems: 'center', marginBottom: '14px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#B45309' }}>Luân lưu</span>
                {['a', 'b'].map((side) => (
                  <input key={side} inputMode="numeric" maxLength={2} value={tiebreak[side]}
                    onChange={(event) => setTiebreak((prev) => ({ ...prev, [side]: event.target.value.replace(/\D/g, '') }))}
                    style={{ ...inputStyle, textAlign: 'center', fontWeight: 600, fontSize: '15px' }} />
                ))}
                <span />
              </div>
            )}
            {isDrawResult && (
              <div style={{ marginBottom: '14px', padding: '8px 12px', borderRadius: '8px', background: '#EFF6FF', color: '#1D4ED8', fontSize: '13px', fontWeight: 600 }}>
                Tỉ số bằng nhau ở vòng bảng / vòng tròn: trận được ghi nhận là Hòa (không có người thắng).
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" onClick={() => setScoreMatch(null)} style={{ padding: '10px 18px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>Hủy</button>
              <button type="submit" disabled={busy || scoreGateMode === 'BLOCKED'} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: '#1D4ED8', color: '#FFFFFF', fontSize: '14px', fontWeight: 700, cursor: 'pointer', opacity: busy || scoreGateMode === 'BLOCKED' ? 0.6 : 1 }}>
                {busy ? 'Đang lưu...' : 'Lưu tỉ số'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: HỦY GIẢI */}
      {showCancelModal && tournament && (
        <div style={modalBackdrop}>
          <form onSubmit={handleCancelTournament} style={{ background: '#FFFFFF', borderRadius: '20px', maxWidth: '460px', width: '100%', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 600, color: '#0F172A' }}>Hủy giải "{tournament.name}"</h3>
            <p style={{ margin: '0 0 14px 0', fontSize: '13px', color: '#B45309', fontWeight: 600 }}>
              Giải bị hủy: hoàn lệ phí cho người tham gia và trả lại ca sân.
            </p>
            <textarea
              required
              maxLength={500}
              rows={3}
              placeholder="Lý do hủy giải (bắt buộc)"
              value={cancelReason}
              onChange={(event) => setCancelReason(event.target.value)}
              style={{ ...inputStyle, resize: 'vertical', marginBottom: '18px' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" onClick={() => setShowCancelModal(false)} style={{ padding: '10px 18px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>Đóng</button>
              <button type="submit" disabled={busy} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: '#DC2626', color: '#FFFFFF', fontSize: '14px', fontWeight: 700, cursor: 'pointer', opacity: busy ? 0.6 : 1 }}>
                {busy ? 'Đang hủy...' : 'Xác nhận hủy giải'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: TẠO GIẢI */}
      {showCreateModal && (
        <div style={{ ...modalBackdrop, alignItems: 'flex-start', overflowY: 'auto' }}>
          <form onSubmit={handleCreateTournament} style={{ background: '#FFFFFF', borderRadius: '20px', maxWidth: '760px', width: '100%', padding: '26px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)', margin: '20px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#0F172A' }}>Tạo giải đấu mới</h3>
                {isPlayer ? (
                  <FacilityPicker
                    facilities={publicFacilities}
                    value={form.facilityId || ''}
                    loading={facilitiesLoad.loading}
                    onChange={(id) => setForm((prev) => ({ ...prev, facilityId: id }))}
                    style={{ marginTop: '6px', minWidth: '320px' }}
                  />
                ) : (
                  <div style={{ fontSize: '13px', color: '#475569', fontWeight: 600 }}>Tại {facility?.name}</div>
                )}
              </div>
              <button type="button" onClick={() => setShowCreateModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 220px', gap: '12px', marginBottom: '18px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Tên giải đấu</label>
                <input required value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} placeholder="VD: Giải cầu lông mùa đông 2026" style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Bộ môn</label>
                <select
                  required
                  value={selectedSportId}
                  disabled={!sports.length}
                  onChange={(event) => setForm((prev) => ({ ...prev, categoryId: event.target.value }))}
                  style={inputStyle}
                >
                  {!sports.length && <option value="">{sportsLoad.error ? 'Không tải được' : 'Đang tải...'}</option>}
                  {sports.map((sport) => (
                    <option key={sport.id} value={sport.id}>{sport.name}</option>
                  ))}
                </select>
                {sportsLoad.error && !sports.length && (
                  <button type="button" onClick={() => setSportsToken((value) => value + 1)} style={{ marginTop: '4px', background: 'none', border: 'none', padding: 0, color: '#1D4ED8', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>
                    Tải lại danh sách môn
                  </button>
                )}
              </div>
            </div>

            {/* Lịch giải: kéo dài tối đa TournamentMaxDays ngày; hạn đăng ký trước ngày bắt đầu ≥ TournamentRegistrationLeadMinutes (tự điền đúng mốc) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '12px', marginBottom: '4px' }}>
              {[
                ['startDate', 'Ngày bắt đầu', createMinStart, undefined, true],
                ['endDate', 'Ngày kết thúc', form.startDate || createMinStart, limits.maxEnd, true],
                ['registrationDeadline', 'Hạn đăng ký', limits.minDeadline, limits.maxDeadline, false],
              ].map(([key, label, min, max, required]) => (
                <div key={key}>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>{label}</label>
                  <input type="date" required={required} min={min} max={max} value={form[key] || ''} onChange={(event) => changeDate(key, event.target.value)} style={inputStyle} />
                  {/* Chế độ test: giải chạy trong ngày nên ngày bắt đầu / hạn đăng ký cần giờ */}
                  {TEST_RULES && key !== 'endDate' && (
                    <input type="time" aria-label={`Giờ ${label.toLowerCase()}`} required={key === 'startDate' || !!form.registrationDeadline} value={form[key === 'startDate' ? 'startTime' : 'deadlineTime']} onChange={(event) => setField(key === 'startDate' ? 'startTime' : 'deadlineTime', event.target.value)} style={{ ...inputStyle, marginTop: '6px' }} />
                  )}
                </div>
              ))}
            </div>
            <div style={{ fontSize: '13px', color: '#64748B', fontWeight: 600, marginBottom: '12px' }}>
              {TEST_RULES
                ? 'Chế độ test: giải bắt đầu từ hôm nay, nhập giờ bắt đầu và giờ hạn đăng ký (hạn đăng ký trước giờ bắt đầu). Ca sân phải cách lúc gửi đủ mốc BE đang cấu hình.'
                : `Bắt đầu sớm nhất ${showDateKey(createMinStart)} (sân được giữ trước ít nhất 96 giờ). Giải kéo dài tối đa ${rules.TournamentMaxDays} ngày. Hạn đăng ký phải trước ngày bắt đầu ít nhất ${formatMinutes(rules.TournamentRegistrationLeadMinutes)}.`}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px', marginBottom: '6px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Cấp giải</label>
                <select value={form.tier || 'AMATEUR'} onChange={(event) => setForm((prev) => ({ ...prev, tier: event.target.value, purpose: event.target.value === 'AMATEUR' && prev.purpose === 'DEVELOPMENT' ? 'EXCHANGE' : prev.purpose }))} style={inputStyle}>
                  {TIERS.map((tier) => <option key={tier.key} value={tier.key}>{tier.label}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Mục đích</label>
                <select value={form.purpose || 'EXCHANGE'} onChange={(event) => setForm((prev) => ({ ...prev, purpose: event.target.value }))} style={inputStyle}>
                  {PURPOSES.map((purpose) => <option key={purpose.key} value={purpose.key} disabled={purpose.key === 'DEVELOPMENT' && (form.tier || 'AMATEUR') === 'AMATEUR'}>{purpose.label}</option>)}
                </select>
              </div>
            </div>
            <div style={{ fontSize: '13px', color: '#64748B', fontWeight: 600, marginBottom: '10px' }}>{TIERS.find((tier) => tier.key === (form.tier || 'AMATEUR'))?.hint}</div>
            {form.tier && form.tier !== 'AMATEUR' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '12px', marginBottom: '12px' }}>
                {(() => {
                  const tier = TIERS.find((item) => item.key === form.tier)
                  return [
                    ['minRating', 'Elo tối thiểu', `Mặc định ${rules[tier?.ruleMinRating] ?? ''}`],
                    ['maxRating', 'Elo tối đa', 'Không giới hạn'],
                    ['minRatedMatches', 'Số trận giải tối thiểu', `Mặc định ${rules[tier?.ruleMinMatches] ?? ''}`],
                  ]
                })().map(([key, label, placeholder]) => (
                  <div key={key}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>{label}</label>
                    <input type="number" placeholder={placeholder} min={0} max={key === 'minRatedMatches' ? 500 : 3000} value={form[key] ?? ''} onChange={(event) => setForm((prev) => ({ ...prev, [key]: event.target.value }))} style={inputStyle} />
                  </div>
                ))}
              </div>
            )}
            {/* Thi đấu: hình thức đăng ký do BTC quyết; số người tối đa (tối thiểu 4); thể thức chốt ngay khi tạo, gợi ý theo số tối đa */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px', marginBottom: '4px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Hình thức đăng ký</label>
                <select value={registration.value} disabled={!!lockedTeamSize} title={lockedTeamSize ? 'Số người mỗi đội theo thể thức trận đã chọn' : undefined} onChange={(event) => setField('registration', event.target.value)} style={inputStyle}>
                  {(registrationChoices.includes(registration) ? registrationChoices : [registration]).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </div>
              {registration.customTeamSize && (
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Số người ra sân mỗi đội</label>
                  <input required type="number" min={CUSTOM_TEAM_SIZE_MIN} max={CUSTOM_TEAM_SIZE_MAX} value={form.customTeamSize} onChange={(event) => setField('customTeamSize', event.target.value)} placeholder={`${CUSTOM_TEAM_SIZE_MIN} đến ${CUSTOM_TEAM_SIZE_MAX}`} style={inputStyle} />
                </div>
              )}
              {sportFormats.length > 0 && (
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Thể thức trận (luật tính điểm)</label>
                  <select value={sportFormat?.id || ''} onChange={(event) => setField('sportFormatId', event.target.value)} style={inputStyle}>
                    {sportFormats.map((f) => <option key={f.id} value={f.id}>{f.name}{f.isDefault ? ' (mặc định)' : ''}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Số {registration.categoryType === 1 ? 'đội' : 'người'} tham gia tối đa</label>
                <input required type="number" min={MIN_PARTICIPANTS} max={128} value={form.maxParticipants} onChange={(event) => setField('maxParticipants', event.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Thể thức thi đấu</label>
                <select value={createFormat} onChange={(event) => setField('format', event.target.value)} style={inputStyle}>
                  {BRACKET_FORMATS.map((f) => <option key={f.key} value={f.key}>{f.label}{f.key === suggestFormat(form.maxParticipants) ? ' (gợi ý)' : ''}</option>)}
                </select>
              </div>
            </div>
            <div style={{ fontSize: '13px', color: '#64748B', fontWeight: 600, marginBottom: '12px' }}>
              {sportFormat && (
                <div style={{ color: '#0F172A', marginBottom: '4px' }}>
                  {sportFormat.summary}
                  {sportFormat.estimatedMatchMinutes ? <span style={{ color: '#475569' }}> · Thời lượng trận ≈ {sportFormat.estimatedMatchMinutes} phút</span> : null}
                  {lockedTeamSize ? <span style={{ color: '#475569' }}> · Mỗi đội tối thiểu {lockedTeamSize} người theo thể thức</span> : null}
                </div>
              )}
              {registration.hint}. Cần tối thiểu {MIN_PARTICIPANTS}; hết hạn đăng ký mà chưa đủ, hệ thống hỏi Ban tổ chức có tiếp tục không.
              {Number(form.maxParticipants) >= 2 && <div style={{ color: '#1D4ED8', marginTop: '2px' }}>{FORMAT_LABEL[createFormat]} với tối đa {form.maxParticipants}: khoảng {estimateMatches(createFormat, form.maxParticipants)} trận.</div>}
              {formatError(createFormat, form.maxParticipants)
                ? <div style={{ color: '#B91C1C', marginTop: '2px' }}>{formatError(createFormat, form.maxParticipants)}</div>
                : formatWarning(createFormat, form.maxParticipants) && <div style={{ color: '#B45309', marginTop: '2px' }}>{formatWarning(createFormat, form.maxParticipants)}</div>}
              <div style={{ marginTop: '2px' }}>Thể thức chốt khi tạo giải, không đổi được ở bước sinh sơ đồ.</div>
            </div>

            {/* Lịch sân cần dùng (người chơi và chủ sân, bắt buộc): ngày, buổi, các sân con. BE giữ mọi ca của các sân này ngay khi gửi giải (quyết định 10/12/2026) */}
            {(
              <div style={{ marginBottom: '14px' }}>
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Lịch sân cần dùng <span style={{ color: '#DC2626' }}>*</span></div>
                {form.schedule.map((row) => (
                  <div key={row.id} style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.3fr 1.4fr 32px', gap: '8px', marginBottom: '6px' }}>
                    <input type="date" aria-label="Ngày" min={scheduleMinDate} max={scheduleMaxDate || undefined} value={row.date} onChange={(event) => updateScheduleRow(row.id, { date: event.target.value })} style={inputStyle} />
                    <select aria-label="Buổi" value={row.session} onChange={(event) => updateScheduleRow(row.id, { session: event.target.value })} style={inputStyle}>
                      {Object.entries(SESSIONS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                    <ScheduleCourtField
                      facilityId={isPlayer ? form.facilityId : facilityId}
                      categoryId={selectedSportId}
                      date={row.date}
                      session={row.session}
                      courtIds={row.courtIds}
                      heldMinutes={row.heldMinutes || 0}
                      onChange={(courtIds, heldMinutes) => updateScheduleRow(row.id, { courtIds, heldMinutes })}
                      reloadToken={courtReload}
                    />
                    <button type="button" aria-label="Xóa dòng lịch sân" onClick={() => setField('schedule', form.schedule.filter((other) => other.id !== row.id))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', display: 'flex', alignItems: 'center' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>close</span>
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  disabled={!form.startDate || noScheduleDay}
                  onClick={() => setField('schedule', [...form.schedule, { id: crypto.randomUUID(), date: form.schedule.length || form.startDate < scheduleMinDate ? '' : form.startDate, session: 'FULL_DAY', courtIds: [] }])}
                  style={{ ...smallButton('#FFFFFF', '#334155', '1px dashed #CBD5E1'), cursor: form.startDate && !noScheduleDay ? 'pointer' : 'not-allowed' }}
                >
                  + Thêm ngày thi đấu
                </button>
                {noScheduleDay && (
                  <div style={{ fontSize: '13px', color: '#B91C1C', fontWeight: 600, marginTop: '6px' }}>
                    Ngày có chọn sân phải từ {showDateKey(scheduleMinDate)} trở đi (cách lúc gửi ít nhất 96 giờ), nhưng giải kết thúc ngày {showDateKey(scheduleMaxDate)}. Dời ngày kết thúc (hoặc ngày bắt đầu) tới ít nhất {showDateKey(scheduleMinDate)} để chọn sân.
                  </div>
                )}
                <div style={{ fontSize: '13px', color: '#64748B', fontWeight: 600, marginTop: '4px' }}>
                  {form.startDate ? `Mỗi ngày không trùng buổi. Chọn ${isPlayer ? 'cơ sở, ' : ''}bộ môn, ngày và buổi rồi bấm "Chọn sân". ${TEST_RULES ? 'Ca quá gần lúc gửi sẽ báo "Quá gần" khi chọn sân.' : 'Ngày có chọn sân phải cách lúc gửi ít nhất 96 giờ (4 ngày).'} Sân được giữ ngay khi gửi, Admin duyệt thì giữ hẳn cho giải.` : 'Chọn ngày bắt đầu trước.'}
                </div>
                {/* Môn không có thời lượng trận theo thể thức: BTC nhập để tính đủ / thiếu giờ sân (không gửi lên khi tạo giải) */}
                {heldMinutes > 0 && !sportFormat?.estimatedMatchMinutes && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#475569', marginTop: '8px' }}>
                    Phút mỗi trận để tính giờ sân
                    <input type="number" min={MATCH_MINUTES_MIN} max={MATCH_MINUTES_MAX} value={createMatchMinutesInput} onChange={(event) => setCreateMatchMinutesInput(event.target.value)} style={{ ...inputStyle, width: '96px' }} />
                  </label>
                )}
                {capacityWanted && (
                  <CapacityNotice
                    capacity={capacityLoad.key === capacityKey && capacityParams === wantedKey ? capacityLoad.data : null}
                    error={capacityLoad.key === capacityKey ? capacityLoad.error : ''}
                    loading
                    onPickFormat={(format) => setField('format', format)}
                    style={{ marginTop: '8px' }}
                  />
                )}
                {scheduleConflicts.length > 0 && (
                  <div style={{ marginTop: '8px', padding: '10px 12px', borderRadius: '8px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', fontSize: '13px', display: 'grid', gap: '2px' }}>
                    <strong>{scheduleConflicts.length} ca vừa có người đặt hoặc đang được giữ. Vui lòng chọn lại sân:</strong>
                    {scheduleConflicts.map((c) => <span key={c.slotId}>{c.courtName} {formatDateTime(c.startTime)}–{formatTime(c.endTime)}: {c.reason}</span>)}
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px', marginBottom: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Lệ phí (đ)</label>
                <input inputMode="numeric" value={form.entryFee} onChange={(event) => setField('entryFee', formatAmountInput(event.target.value))} placeholder="0 = miễn phí" style={inputStyle} />
              </div>
            </div>

            <div style={{ fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Giải thưởng (chỉ hiển thị, Ban tổ chức tự trao ngoài hệ thống)</div>
            {form.prizes.map((prize, prizeIndex) => (
              <div key={prizeIndex} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 32px', gap: '8px', marginBottom: '6px' }}>
                <input value={prize.position} onChange={(event) => updatePrize(prizeIndex, { position: event.target.value })} placeholder="Hạng (VD: Vô địch)" style={inputStyle} />
                <input inputMode="numeric" value={prize.rewardAmount} onChange={(event) => updatePrize(prizeIndex, { rewardAmount: formatAmountInput(event.target.value) })} placeholder="Tiền thưởng (đ)" style={inputStyle} />
                <button type="button" aria-label="Xóa giải thưởng" onClick={() => setField('prizes', form.prizes.filter((_, i) => i !== prizeIndex))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', display: 'flex', alignItems: 'center' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>close</span>
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setField('prizes', [...form.prizes, { position: ['Vô địch', 'Á quân', 'Hạng ba'][form.prizes.length] || '', rewardAmount: '' }])}
              style={{ ...smallButton('#FFFFFF', '#334155', '1px dashed #CBD5E1'), marginBottom: '16px' }}
            >
              + Thêm giải thưởng
            </button>

            {/* Nhân sự nhập ngay khi tạo giải (BE 01/12: trường staffs). Trọng tài / nhân sự điểm danh cần tài khoản SportNexus */}
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Nhân sự giải (không bắt buộc, thêm sau cũng được)</div>
            {form.staffs.map((staff) => (
              <div key={staff.id} style={{ display: 'grid', gridTemplateColumns: staff.role === 'OTHER' ? '1fr 1.2fr 1fr 32px' : '1fr 1.2fr 1fr 32px', gap: '8px', marginBottom: '6px' }}>
                <select aria-label="Vai trò nhân sự" value={staff.role} onChange={(event) => updateStaff(staff.id, { role: event.target.value })} style={inputStyle}>
                  {CREATE_STAFF_ROLES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
                {staff.role === 'OTHER' ? (
                  <>
                    <input aria-label="Họ tên nhân sự" maxLength={100} value={staff.fullName} onChange={(event) => updateStaff(staff.id, { fullName: event.target.value })} placeholder="Họ tên" style={inputStyle} />
                    <input aria-label="Số điện thoại nhân sự" maxLength={15} inputMode="tel" value={staff.phone} onChange={(event) => updateStaff(staff.id, { phone: event.target.value })} placeholder="Số điện thoại" style={inputStyle} />
                  </>
                ) : (
                  <>
                    {/* Đổi số điện thoại thì phải tìm lại tài khoản */}
                    <input aria-label="Số điện thoại tài khoản nhân sự" maxLength={15} inputMode="tel" value={staff.phone} onChange={(event) => updateStaff(staff.id, { phone: event.target.value, accountId: '', fullName: '' })} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); if (staff.phone.trim()) findStaffAccount(staff) } }} placeholder="Số điện thoại tài khoản SportNexus" style={inputStyle} />
                    {staff.accountId ? (
                      <div title={staff.fullName} style={{ ...inputStyle, display: 'flex', alignItems: 'center', gap: '4px', background: '#F0FDF4', borderColor: '#BBF7D0', color: '#15803D', fontWeight: 600, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{staff.fullName || 'Đã tìm thấy'}</div>
                    ) : (
                      <button type="button" onClick={() => findStaffAccount(staff)} disabled={!staff.phone.trim() || lookingStaffId === staff.id} style={{ ...smallButton('#FFFFFF', '#334155', '1px solid #CBD5E1'), cursor: staff.phone.trim() ? 'pointer' : 'not-allowed' }}>
                        {lookingStaffId === staff.id ? 'Đang tìm…' : 'Tìm'}
                      </button>
                    )}
                  </>
                )}
                <button type="button" aria-label="Xóa nhân sự" onClick={() => setField('staffs', form.staffs.filter((other) => other.id !== staff.id))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', display: 'flex', alignItems: 'center' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>close</span>
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setField('staffs', [...form.staffs, { id: crypto.randomUUID(), role: 'CHECKIN', phone: '', fullName: '', accountId: '' }])}
              style={{ ...smallButton('#FFFFFF', '#334155', '1px dashed #CBD5E1') }}
            >
              + Thêm nhân sự
            </button>
            <div style={{ fontSize: '13px', color: '#64748B', fontWeight: 600, margin: '4px 0 16px' }}>
              Nhân sự điểm danh quét mã QR từng trận, tối đa số sân × 2 người{maxCheckInStaff ? ` (lịch sân hiện tại: ${maxCheckInStaff} người)` : ''}. Trọng tài nhập tỉ số các trận được phân công.
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Giới thiệu giải (không bắt buộc)</label>
              <textarea rows={3} maxLength={4000} value={form.rules || ''} onChange={(event) => setField('rules', event.target.value)} placeholder="Giới thiệu ngắn hiện trên thẻ giải cho người chơi" style={{ ...inputStyle, resize: 'vertical' }} />
            </div>

            {/* Hồ sơ gửi Admin duyệt: 4 ô PDF theo file mẫu; người chơi tổ chức bắt buộc hợp đồng thuê sân */}
            <div style={{ marginBottom: '6px' }}>
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>Hồ sơ gửi Admin duyệt</div>
              <TournamentDocumentsField value={form.documents} onChange={(documents) => setField('documents', documents)} contractRequired={isPlayer} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '18px' }}>
              <button type="button" onClick={() => setShowCreateModal(false)} style={{ padding: '11px 20px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>Hủy</button>
              <button type="submit" disabled={busy} style={{ padding: '11px 22px', borderRadius: '8px', border: 'none', background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)', color: '#FFFFFF', fontSize: '14px', fontWeight: 600, cursor: 'pointer', opacity: busy ? 0.6 : 1 }}>
                {busy ? 'Đang tạo...' : 'Tạo giải đấu'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
