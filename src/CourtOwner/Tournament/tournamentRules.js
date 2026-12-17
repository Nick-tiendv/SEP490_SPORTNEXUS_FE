// Luật ngày và gợi ý thể thức khi tạo / sửa giải (nhóm chốt 20–23/11/2026).
// Ngày dạng 'YYYY-MM-DD' theo giờ máy (ô <input type="date">), nên 48 giờ quy thành 2 ngày.
import { addDays, toDateKey } from '../shared.js'

// ---------- Chế độ test (docs/test-giai-dau-nhanh.md) ----------
// Bật khi có VITE_TOURNAMENT_TEST_RULES=true: .env.local khi dev, hoặc biến môi trường trên Vercel để cả nhóm test
// (đặt cho môi trường Preview, KHÔNG đặt cho Production). Tắt = xóa biến rồi build / deploy lại, không cần sửa code.
// `npm test` luôn dùng luật thật. Luật thời gian mới thêm sau này: viết ở file này và đọc TEST_RULES nếu cần nới khi test.
// Nới để chạy trọn luồng trong ~15 phút: bắt đầu ngay hôm nay, ngày bắt đầu / hạn đăng ký nhập kèm giờ, chọn sân từ ngày bắt đầu
// (mốc giữ sân trước do BE kiểm tra theo cấu hình Tournament:*), BTC hủy giải lúc nào cũng được.
const env = (typeof import.meta !== 'undefined' && import.meta.env) || {}
export const TEST_RULES = String(env.VITE_TOURNAMENT_TEST_RULES) === 'true'

export const DEADLINE_GAP_DAYS = TEST_RULES ? 0 : 2 // hạn đăng ký trước ngày bắt đầu ít nhất 48 giờ (test: cùng ngày, so theo giờ)
export const MAX_DURATION_MONTHS = 1 // giải kéo dài tối đa 1 tháng kể từ ngày bắt đầu

// Cộng tháng, ngày cuối tháng được kẹp lại (31/01 + 1 tháng = 28/02 hoặc 29/02).
export const addMonths = (dateKey, months) => {
  const [y, m, d] = dateKey.split('-').map(Number)
  const lastDay = new Date(y, m - 1 + months + 1, 0).getDate()
  return toDateKey(new Date(y, m - 1 + months, Math.min(d, lastDay)))
}

// Giới hạn min / max cho từng ô ngày.
export const dateLimits = (startDate, today = toDateKey()) => ({
  minStart: addDays(today, DEADLINE_GAP_DAYS),
  minEnd: startDate || addDays(today, DEADLINE_GAP_DAYS),
  maxEnd: startDate ? addMonths(startDate, MAX_DURATION_MONTHS) : undefined,
  minDeadline: today,
  maxDeadline: startDate ? addDays(startDate, -DEADLINE_GAP_DAYS) : undefined,
})

// Hạn đăng ký mặc định: đúng 48 giờ trước ngày bắt đầu.
export const defaultDeadline = (startDate) => (startDate ? addDays(startDate, -DEADLINE_GAP_DAYS) : '')

// Trả về câu lỗi đầu tiên, hoặc '' nếu hợp lệ.
// changed: khi sửa giải, chỉ kiểm tra các luật mới với ô vừa đổi (giải tạo theo luật cũ, vd hạn đăng ký 24 giờ,
// vẫn lưu được tên / điều lệ). Thứ tự ngày (kết thúc ≥ bắt đầu, hạn đăng ký ≤ bắt đầu) luôn kiểm tra.
export function validateTournamentDates({ startDate, endDate, registrationDeadline }, { today = toDateKey(), requireDates = true, changed } = {}) {
  const isChanged = (...keys) => !changed || keys.some((key) => changed.has(key))
  if (requireDates && (!startDate || !endDate)) return 'Vui lòng chọn ngày bắt đầu và ngày kết thúc.'
  const limits = dateLimits(startDate, today)
  if (startDate && isChanged('startDate') && startDate < limits.minStart) return TEST_RULES ? 'Chế độ test: ngày bắt đầu sớm nhất là hôm nay.' : 'Ngày bắt đầu phải cách hôm nay ít nhất 2 ngày (để còn 48 giờ cho hạn đăng ký).'
  if (endDate && isChanged('endDate') && endDate < today) return 'Ngày kết thúc không được ở quá khứ.'
  if (startDate && endDate && endDate < startDate) return 'Ngày kết thúc phải từ ngày bắt đầu trở đi.'
  if (startDate && endDate && isChanged('startDate', 'endDate') && endDate > limits.maxEnd) return 'Giải kéo dài tối đa 1 tháng kể từ ngày bắt đầu.'
  if (registrationDeadline && isChanged('registrationDeadline') && registrationDeadline < today) return 'Hạn đăng ký không được ở quá khứ.'
  if (registrationDeadline && startDate && registrationDeadline > startDate) return 'Hạn đăng ký phải trước ngày bắt đầu.'
  if (registrationDeadline && startDate && isChanged('startDate', 'registrationDeadline') && registrationDeadline > limits.maxDeadline) return TEST_RULES ? 'Chế độ test: hạn đăng ký không được sau ngày bắt đầu.' : 'Hạn đăng ký phải trước ngày bắt đầu ít nhất 48 giờ.'
  return ''
}

// Ngày + giờ (giờ máy) → ISO gửi BE. Ngày trơn BE hiểu là 00:00 nên giải / hạn đăng ký trong ngày phải gửi kèm giờ.
export const dateTimeForApi = (dateKey, time = '00:00') => {
  if (!dateKey) return null
  const [y, m, d] = dateKey.split('-').map(Number)
  const [h, min] = String(time || '00:00').split(':').map(Number)
  return new Date(y, m - 1, d, h || 0, min || 0).toISOString()
}

// Hạn đăng ký gửi BE. Luật thật giữ nguyên dạng ngày như trước. Chế độ test gửi kèm giờ BTC nhập (mặc định 23:59).
export const deadlineForApi = (dateKey, time = '23:59') => {
  if (!dateKey) return null
  return TEST_RULES ? dateTimeForApi(dateKey, time || '23:59') : dateKey
}

// Chế độ test: ngày bắt đầu và hạn đăng ký có giờ. Giờ bắt đầu sau lúc này, hạn đăng ký sau lúc này và trước giờ bắt đầu.
export function validateTestTimes({ startDate, startTime, registrationDeadline, deadlineTime }, now = new Date()) {
  if (!startDate) return ''
  if (!startTime) return 'Chế độ test: nhập giờ bắt đầu giải.'
  const start = new Date(dateTimeForApi(startDate, startTime))
  if (start <= now) return 'Chế độ test: giờ bắt đầu phải sau lúc này.'
  if (!registrationDeadline) return ''
  if (!deadlineTime) return 'Chế độ test: nhập giờ hạn đăng ký.'
  const deadline = new Date(dateTimeForApi(registrationDeadline, deadlineTime))
  if (deadline <= now) return 'Chế độ test: hạn đăng ký phải sau lúc này.'
  if (deadline >= start) return 'Chế độ test: hạn đăng ký phải trước giờ bắt đầu.'
  return ''
}

// ---------- BTC tự đặt giờ trận ----------
// BE: trận dài 5–720 phút, giờ bắt đầu ở tương lai. Trùng sân / đấu thủ / trọng tài và nằm ngoài ca đã giữ do BE kiểm tra.
export const MATCH_MINUTES_MIN = 5
export const MATCH_MINUTES_MAX = 720
// Giờ nghỉ giữa 2 trận liền nhau trên cùng sân khi tự xếp lịch (BE MaxBreakMinutes)
export const BREAK_MINUTES_MAX = 240

// "HH:mm" + số phút -> "HH:mm" (không qua ngày: quá 23:59 thì dừng ở 23:59).
export const addMinutesToTime = (time, minutes) => {
  if (!/^\d{1,2}:\d{2}/.test(String(time || ''))) return ''
  const [h, m] = time.split(':').map(Number)
  const total = Math.min(h * 60 + m + Number(minutes || 0), 23 * 60 + 59)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export function validateMatchTime({ date, startTime, endTime }, now = new Date()) {
  if (!date || !startTime || !endTime) return 'Nhập giờ bắt đầu và giờ kết thúc trận.'
  const start = new Date(dateTimeForApi(date, startTime))
  const minutes = (new Date(dateTimeForApi(date, endTime)) - start) / 60000
  if (minutes <= 0) return 'Giờ kết thúc phải sau giờ bắt đầu.'
  if (minutes < MATCH_MINUTES_MIN || minutes > MATCH_MINUTES_MAX) return `Trận dài từ ${MATCH_MINUTES_MIN} đến ${MATCH_MINUTES_MAX} phút.`
  if (start <= now) return 'Giờ bắt đầu phải sau lúc này.'
  return ''
}

// BTC tự hủy giải được tới 24 giờ trước hạn đăng ký. Sau mốc đó chỉ hủy qua quyết định "thiếu người"
// (sau hạn đăng ký) hoặc do Admin. Không có hạn đăng ký thì không chặn.
export const CANCEL_LOCK_HOURS = 24
export const canOrganizerCancel = (registrationDeadline, now = new Date()) => {
  if (TEST_RULES || !registrationDeadline) return true
  const deadline = new Date(registrationDeadline)
  if (Number.isNaN(deadline.getTime())) return true
  return now.getTime() < deadline.getTime() - CANCEL_LOCK_HOURS * 3600 * 1000
}

// ---------- Thể thức ----------
export const FORMAT_LABEL = {
  KNOCKOUT: 'Loại trực tiếp',
  ROUND_ROBIN: 'Vòng tròn',
  GROUP_KNOCKOUT: 'Vòng bảng + loại trực tiếp',
}

// BE trả thể thức kiểu 'Knockout' / 'RoundRobin' / 'GroupKnockout' (body tạo giải dùng 'KNOCKOUT'...). '' = không rõ.
export const normalizeFormat = (value) => {
  const key = String(value || '').trim().replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()
  return FORMAT_LABEL[key] ? key : ''
}

// Giới hạn cứng của BE: vòng tròn 3–8 đấu thủ, vòng bảng từ 6, loại trực tiếp từ 2.
export const FORMAT_RANGE = { KNOCKOUT: [2, Infinity], ROUND_ROBIN: [3, 8], GROUP_KNOCKOUT: [6, Infinity] }
export function formatError(format, count) {
  const range = FORMAT_RANGE[format]
  const n = Number(count)
  if (!range || !Number.isFinite(n)) return ''
  const [min, max] = range
  if (n > max) return `${FORMAT_LABEL[format]} chỉ cho tối đa ${max} đấu thủ.`
  if (n < min) return `${FORMAT_LABEL[format]} cần ít nhất ${min} đấu thủ.`
  return ''
}

// Gợi ý: đến 8 đấu thủ loại trực tiếp, từ 9 vòng bảng rồi loại trực tiếp.
export const suggestFormat = (count) => (Number(count) >= 9 ? 'GROUP_KNOCKOUT' : 'KNOCKOUT')

const largestPowerOfTwoAtMost = (n) => 2 ** Math.floor(Math.log2(n))

// Số trận ước tính (chưa tính tranh hạng 3). Vòng bảng: số bảng = ceil(n/4), chia đều người vào các bảng,
// vào vòng loại = lũy thừa 2 lớn nhất ≤ 2 × số bảng. BE có thể chia khác đôi chút.
export function estimateMatches(format, count) {
  const n = Number(count)
  if (!Number.isFinite(n) || n < 2) return 0
  if (format === 'ROUND_ROBIN') return (n * (n - 1)) / 2
  if (format === 'GROUP_KNOCKOUT') {
    const groups = Math.ceil(n / 4)
    const base = Math.floor(n / groups)
    const bigger = n % groups // số bảng có thêm 1 người
    const pairs = (k) => (k * (k - 1)) / 2
    const groupMatches = bigger * pairs(base + 1) + (groups - bigger) * pairs(base)
    return groupMatches + largestPowerOfTwoAtMost(2 * groups) - 1
  }
  return n - 1
}

// Cảnh báo khi thể thức đã chọn không hợp với số đấu thủ ('' = không có gì cần cảnh báo).
export function formatWarning(format, count) {
  const n = Number(count)
  if (!Number.isFinite(n) || n < 2) return ''
  if (format === 'ROUND_ROBIN' && n > 6) return `Vòng tròn với ${n} đấu thủ là ${estimateMatches(format, n)} trận, quá nhiều cho một giải.`
  if (format === 'GROUP_KNOCKOUT' && n < 9) return `Dưới 9 đấu thủ nên chọn loại trực tiếp; chia bảng sẽ có bảng quá ít người.`
  if (format === 'KNOCKOUT' && n >= 9) return `Từ 9 đấu thủ, loại trực tiếp làm một nửa số người chỉ đấu 1 trận; nên chọn vòng bảng + loại trực tiếp.`
  return ''
}

// ---------- Lịch sân BTC yêu cầu (requestedSchedule) ----------
export const SESSIONS = {
  MORNING: 'Sáng (06:00–12:00)',
  AFTERNOON: 'Chiều (12:00–18:00)',
  EVENING: 'Tối (18:00–22:00)',
  FULL_DAY: 'Cả ngày (06:00–22:00)',
}
const showDate = (dateKey) => dateKey.split('-').reverse().join('/')

// Ca thi đấu BTC chọn sân phải cách lúc gửi ít nhất 96 giờ (BE MinSlotLead: 24 giờ chờ duyệt + 24 giờ nhận đăng ký
// + 48 giờ hạn đăng ký trước giờ bắt đầu), nên ngày có chọn sân sớm nhất là hôm nay + 4.
// Chế độ test: BE rút các mốc này bằng cấu hình Tournament:*, FE không chặn theo ngày; ca nào quá gần thì ô chọn sân báo theo BE.
export const SLOT_LEAD_DAYS = TEST_RULES ? 0 : 4
export const minScheduleDate = (today = toDateKey()) => addDays(today, SLOT_LEAD_DAYS)

// rows: [{ date, session, courtIds }]. Trả câu lỗi đầu tiên hoặc ''. Sân còn trống hay không do BE kiểm tra.
// required: form tạo giải (người chơi và chủ sân) bắt buộc chọn sân; ca được giữ ngay khi gửi, Admin duyệt thì giữ hẳn cho giải.
export function validateSchedule(rows, { startDate, endDate }, today = toDateKey(), { required = false } = {}) {
  if (!rows?.length) return required ? 'Chọn ít nhất 1 ngày thi đấu và sân cần dùng.' : ''
  if (!startDate) return 'Chọn ngày bắt đầu trước khi nhập lịch sân.'
  const lastDate = endDate || startDate
  const seen = []
  for (const row of rows) {
    if (!row.date) return 'Chọn ngày cho từng dòng lịch sân.'
    if (row.date < startDate || row.date > lastDate) return `Ngày ${showDate(row.date)} nằm ngoài thời gian diễn ra giải.`
    if (row.date < minScheduleDate(today)) return `Ngày ${showDate(row.date)} quá gần: ngày có chọn sân phải từ ${showDate(minScheduleDate(today))} trở đi (cách lúc gửi ít nhất 96 giờ).`
    if (!SESSIONS[row.session]) return 'Chọn buổi cho từng dòng lịch sân.'
    if (!row.courtIds?.length) return `Ngày ${showDate(row.date)}: chọn ít nhất 1 sân.`
    // Cả ngày trùng mọi buổi trong cùng ngày
    if (seen.some((other) => other.date === row.date && (other.session === row.session || other.session === 'FULL_DAY' || row.session === 'FULL_DAY'))) {
      return `Ngày ${showDate(row.date)} bị trùng buổi.`
    }
    seen.push(row)
  }
  return ''
}

// ---------- Tỉ số trận (PUT /matches/{id}/score, dùng lại cho khiếu nại UPDATE_SCORE) ----------
// sets: [{ a, b }] dạng chuỗi từ ô nhập; tiebreak: { a, b } (luân lưu, để trống nếu không có).
// Trả { payload } hoặc { error }.
export function buildScorePayload({ resultType = 'NORMAL', sets = [], winnerId = '', tiebreak = { a: '', b: '' } }) {
  const filled = sets
    .filter((set) => set.a !== '' || set.b !== '')
    .map((set, index) => ({ setNumber: index + 1, scoreP1: Number(set.a) || 0, scoreP2: Number(set.b) || 0 }))
  if (filled.some((set) => set.scoreP1 < 0 || set.scoreP2 < 0)) return { error: 'Tỉ số không được âm.' }
  const payload = { sets: [], winnerId: null, tiebreakP1: null, tiebreakP2: null, resultType }
  if (resultType === 'WALKOVER') {
    if (!winnerId) return { error: 'Chọn bên được xử thắng.' }
    return { payload: { ...payload, winnerId } }
  }
  if (!filled.length) return { error: 'Nhập tỉ số ít nhất 1 hiệp.' }
  payload.sets = filled
  if (resultType === 'RETIRED') {
    if (!winnerId) return { error: 'Chọn bên thắng (bên còn lại bỏ cuộc).' }
    payload.winnerId = winnerId
    return { payload }
  }
  const hasTiebreak = tiebreak.a !== '' || tiebreak.b !== ''
  if (hasTiebreak) {
    if (tiebreak.a === '' || tiebreak.b === '' || Number(tiebreak.a) === Number(tiebreak.b)) return { error: 'Tỉ số luân lưu phải đủ hai bên và không bằng nhau.' }
    payload.tiebreakP1 = Number(tiebreak.a)
    payload.tiebreakP2 = Number(tiebreak.b)
  }
  return { payload }
}

// ---------- Ô nhập điểm theo thể thức của giải (scoring trong chi tiết trận / giải) ----------
// scoring: SportScoringLimits của BE. Trả null khi giải chưa có thể thức (không có setsToWin / regularPeriods): dùng cách nhập cũ.
// rows: [{ a, b }] đang nhập. isGroupStage: true / false / null (chưa biết).
// SETS: luôn hiện maxPeriods ván; một bên thắng đủ setsToWin ván thì khóa các ván sau (không gửi).
// TOTAL_SCORE: luôn hiện đủ regularPeriods hiệp; hòa sau hiệp chính mới thêm được hiệp phụ (tối đa extraTimePeriods);
// luân lưu chỉ hiện khi có luân lưu và vẫn hòa sau khi nhập hết hiệp phụ. Vòng bảng được hòa thì không có hiệp phụ / luân lưu.
const filledRow = (row) => row?.a !== '' && row?.a != null && row?.b !== '' && row?.b != null
const sumRows = (list) => list.reduce((sum, row) => ({ a: sum.a + (Number(row.a) || 0), b: sum.b + (Number(row.b) || 0) }), { a: 0, b: 0 })
const padRows = (rows, length) => [...rows, ...Array.from({ length: Math.max(0, length - rows.length) }, () => ({ a: '', b: '' }))]

export function scoreLayout(scoring, rows = [], { isGroupStage = null } = {}) {
  const mode = String(scoring?.scoringMode || '').toUpperCase()
  const label = scoring?.periodLabel || (mode === 'SETS' ? 'Ván' : 'Hiệp')
  const maxPoints = Number(scoring?.maxPointsPerPeriod) || null

  if (mode === 'SETS' && Number(scoring?.setsToWin) > 0) {
    const setsToWin = Number(scoring.setsToWin)
    const maxPeriods = Number(scoring.maxPeriods) || setsToWin * 2 - 1
    const all = padRows(rows, maxPeriods).slice(0, maxPeriods)
    let wins = { a: 0, b: 0 }
    let lockFrom = maxPeriods
    for (let i = 0; i < all.length; i += 1) {
      if (!filledRow(all[i]) || Number(all[i].a) === Number(all[i].b)) continue
      wins = Number(all[i].a) > Number(all[i].b) ? { ...wins, a: wins.a + 1 } : { ...wins, b: wins.b + 1 }
      if (wins.a >= setsToWin || wins.b >= setsToWin) { lockFrom = i + 1; break }
    }
    return {
      mode: 'SETS', maxPoints, rows: all,
      items: all.map((_, i) => ({ label: `${label} ${i + 1}`, locked: i >= lockFrom, removable: false })),
      submitRows: all.slice(0, lockFrom),
      canAddExtra: false, showShootout: false, isDraw: false,
    }
  }

  if (mode === 'TOTAL_SCORE' && Number(scoring?.regularPeriods) > 0) {
    const regular = Number(scoring.regularPeriods)
    const maxExtra = Number(scoring.extraTimePeriods) || 0
    const all = padRows(rows, regular)
    const regularRows = all.slice(0, regular)
    const regularDone = regularRows.every(filledRow)
    const regularTotals = sumRows(regularRows)
    const regularTied = regularDone && regularTotals.a === regularTotals.b
    const groupDraw = isGroupStage === true && scoring.allowDrawInGroupStage === true
    const extraRows = regularTied && !groupDraw ? all.slice(regular, regular + maxExtra) : []
    const visible = [...regularRows, ...extraRows]
    const totals = sumRows(visible)
    const showShootout = scoring.allowsPenaltyShootout === true && !groupDraw && regularTied
      && extraRows.length === maxExtra && visible.every(filledRow) && totals.a === totals.b
    return {
      mode: 'TOTAL_SCORE', maxPoints, rows: visible,
      items: visible.map((_, i) => (i < regular
        ? { label: `${label} ${i + 1}`, locked: false, removable: false }
        : { label: `Hiệp phụ ${i - regular + 1}`, locked: false, removable: i === visible.length - 1 })),
      submitRows: visible,
      canAddExtra: regularTied && !groupDraw && extraRows.length < maxExtra,
      showShootout,
      isDraw: groupDraw && regularTied,
    }
  }
  return null
}

// ---------- Khiếu nại trận: người khiếu nại chuyển Admin (POST /match-complaints/{id}/escalate) ----------
// Được chuyển 1 lần khi: BTC đã quyết định và chưa quá 24 giờ, hoặc BTC chưa xử lý và đã quá 24 giờ kể từ lúc gửi.
export const ESCALATE_WINDOW_HOURS = 24
export function canEscalateComplaint(report, now = new Date()) {
  if (String(report?.targetType || '').toUpperCase() !== 'MATCH') return false
  if (report.isEscalatedToAdmin || report.resolvedByAdminId) return false
  if (String(report.status || '').toUpperCase() === 'WITHDRAWN') return false
  const hours = (value) => (now.getTime() - new Date(value).getTime()) / 3600000
  if (report.organizerDecidedAt) return hours(report.organizerDecidedAt) < ESCALATE_WINDOW_HOURS
  return String(report.status || '').toUpperCase() === 'PENDING' && !!report.createdAt && hours(report.createdAt) >= ESCALATE_WINDOW_HOURS
}

// ---------- Điều kiện người chơi tổ chức giải (nhóm chốt 24/11) ----------
// Fair Play ≥ 90 (BE hiện kiểm tra ≥ 80, đã báo BE nâng lên). Xác thực CCCD: chờ BE có eKYC cho người chơi.
// Chưa biết điểm (chưa tải xong / API lỗi) thì không chặn, để BE quyết.
export const ORGANIZER_MIN_FAIR_PLAY = 90
export function organizerBlockReason(fairPlayScore) {
  if (fairPlayScore == null || fairPlayScore === '') return ''
  const score = Number(fairPlayScore)
  if (!Number.isFinite(score) || score >= ORGANIZER_MIN_FAIR_PLAY) return ''
  return `Cần điểm Fair Play từ ${ORGANIZER_MIN_FAIR_PLAY} để tổ chức giải (hiện tại ${Math.round(score * 10) / 10}).`
}

// ---------- Điểm danh trước khi thi đấu (nhóm chốt 24/11) ----------
// Chưa điểm danh thì không được thi đấu: chỉ nhập tỉ số khi cả hai bên đã điểm danh. Thiếu một bên → chỉ được
// xử thắng (WALKOVER) cho bên có mặt; thiếu cả hai → phải điểm danh trước. Không áp dụng khi sửa tỉ số do khiếu nại.
// sides: [{ id, name, checkedIn? }] (id = participantId); participants: GET /tournaments/{id}/participants.
// Điểm danh theo từng trận (BE 01/12): ưu tiên side.checkedIn (participant1CheckedIn / participant2CheckedIn của trận);
// thiếu thì dùng isCheckedIn của người tham gia. Trả null khi không có dữ liệu nào (để BE quyết).
export function checkInGate(sides, participants) {
  const perMatch = sides.every((side) => typeof side.checkedIn === 'boolean')
  if (!perMatch && (!Array.isArray(participants) || !participants.length)) return null
  const find = (side) => participants.find((p) => (side.id ? String(p.participantId) === String(side.id) : (p.teamName || p.fullName) === side.name))
  const isIn = (side) => (perMatch ? side.checkedIn : Boolean(find(side)?.isCheckedIn))
  const present = sides.filter(isIn)
  const absent = sides.filter((side) => !isIn(side))
  if (!absent.length) return { absent, present, mode: 'OK', message: '' }
  const names = absent.map((side) => side.name).join(', ')
  if (present.length) {
    return { absent, present, mode: 'WALKOVER_ONLY', message: `${names} chưa điểm danh: chỉ được xử thắng cho ${present[0].name}, hoặc điểm danh trước khi nhập tỉ số.` }
  }
  return { absent, present, mode: 'BLOCKED', message: `${names} chưa điểm danh: cần điểm danh trước khi nhập kết quả.` }
}

// ---------- Ô chọn cơ sở tổ chức (người chơi tạo giải) ----------
// Bỏ dấu để gõ "ha noi" vẫn ra "Hà Nội"
const foldText = (text) => String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')

// Lọc cơ sở theo tên / địa chỉ: mọi từ gõ vào đều phải có mặt (không phân biệt dấu, thứ tự). Tên khớp đầu chuỗi lên trước.
export function matchFacilities(facilities, query) {
  const words = foldText(query).split(/\s+/).filter(Boolean)
  if (!words.length) return facilities
  const hits = facilities.filter((f) => {
    const text = foldText(`${f.name} ${f.address || ''}`)
    return words.every((word) => text.includes(word))
  })
  const first = foldText(query).trim()
  return hits.sort((a, b) => Number(foldText(b.name).startsWith(first)) - Number(foldText(a.name).startsWith(first)))
}

// ---------- Hình thức đăng ký theo môn ----------
// categoryType gửi dạng số: 0 = đơn, 1 = đội cố định (PREMADE_TEAMS), 2 = đôi bốc thăm.
// Số người mỗi đội theo BE (SportTeamFormats): bóng đá sân 5 / 7 / 11, bóng rổ 3x3 / 5x5, môn vợt đôi = 2.
// Môn đồng đội gửi minTeamSize = số người ra sân (BE kiểm tra lúc đội đăng ký), tối đa theo cấu hình môn để có dự bị.
const teamOptions = (sizes, label) => sizes.map((size) => ({
  value: `1-${size}`, categoryType: 1, teamSize: size, label: label(size),
  hint: `Đăng ký theo đội, mỗi đội tối thiểu ${size} thành viên (tính cả đội trưởng)`,
}))
const SINGLE = { value: '0', categoryType: 0, teamSize: null, label: 'Đấu đơn (cá nhân)', hint: 'Người chơi đăng ký cá nhân' }
const FIXED_PAIR = { value: '1-2', categoryType: 1, teamSize: null, label: 'Đôi cố định', hint: 'Đăng ký theo đôi 2 người (teamId)' }
const RANDOM_PAIR = { value: '2', categoryType: 2, teamSize: null, label: 'Đôi bốc thăm', hint: 'Đăng ký cá nhân, BTC bốc thăm ghép cặp' }

// scoringRule lấy từ GET /master-data/sports (FOOTBALL, BASKETBALL, BADMINTON, TENNIS, PICKLEBALL…)
export function registrationOptions(scoringRule) {
  const rule = String(scoringRule || '').toUpperCase()
  if (rule === 'FOOTBALL') return teamOptions([5, 7, 11], (size) => `Đội ${size} người (sân ${size})`)
  if (rule === 'BASKETBALL') return teamOptions([3, 5], (size) => `Đội ${size} người (${size}x${size})`)
  if (['BADMINTON', 'TENNIS', 'PICKLEBALL'].includes(rule)) return [SINGLE, FIXED_PAIR, RANDOM_PAIR]
  return [SINGLE, { ...FIXED_PAIR, value: '1', label: 'Đội / đôi cố định', hint: 'Đăng ký theo đội (teamId)' }, RANDOM_PAIR]
}

// Nhãn hình thức đăng ký của giải đã tạo (thẻ giải). categoryType BE trả dạng chữ (SINGLES | PREMADE_TEAMS | RANDOM_DOUBLES) hoặc số.
// Đội cố định ghi rõ số người theo minTeamSize: 2 = đôi, > 2 = "Đội 7 người".
const TYPE_KEYS = ['SINGLES', 'PREMADE_TEAMS', 'RANDOM_DOUBLES']
const typeKey = (categoryType) => (typeof categoryType === 'number' ? TYPE_KEYS[categoryType] : String(categoryType ?? '').toUpperCase())
export const isTeamRegistration = (categoryType) => typeKey(categoryType) === 'PREMADE_TEAMS'
export function registrationLabel({ categoryType, minTeamSize } = {}) {
  const key = typeKey(categoryType)
  if (key === 'SINGLES') return 'Đấu đơn (cá nhân)'
  if (key === 'RANDOM_DOUBLES') return 'Đôi bốc thăm'
  if (key !== 'PREMADE_TEAMS') return ''
  const size = Number(minTeamSize)
  if (size === 2) return 'Đôi cố định'
  return size > 2 ? `Đội ${size} người` : 'Đội / đôi cố định'
}
