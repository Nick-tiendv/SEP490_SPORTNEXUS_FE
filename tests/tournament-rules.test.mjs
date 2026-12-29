import test from 'node:test'
import assert from 'node:assert/strict'
import {
  TEST_RULES,
  dateTimeForApi,
  validateTestTimes,
  addMinutesToTime,
  validateMatchTime,
  registrationLabel,
  registrationOptions,
  isSinglesOrDoublesSport,
  canOrganizerCancel,
  checkInGate,
  deadlineForApi,
  dateLimits,
  defaultDeadline,
  estimateMatches,
  buildScorePayload,
  canEscalateComplaint,
  formatError,
  formatWarning,
  normalizeFormat,
  organizerBlockReason,
  suggestFormat,
  validateSchedule,
  validateTournamentDates,
} from '../src/CourtOwner/Tournament/tournamentRules.js'

const today = '2026-11-23'
const check = (dates, options) => validateTournamentDates(dates, { today, ...options })


test('giải đấu: giới hạn ô ngày và hạn đăng ký mặc định 48 giờ', () => {
  const limits = dateLimits('2026-12-10', today)
  assert.equal(limits.minStart, '2026-11-25')
  assert.equal(limits.maxDeadline, '2026-12-08')
  assert.equal(limits.maxEnd, '2027-01-09', 'mặc định tối đa 30 ngày (TournamentMaxDays)')
  assert.equal(defaultDeadline('2026-12-10'), '2026-12-08')
  assert.equal(defaultDeadline(''), '')
})

test('giải đấu: kiểm tra ngày khi tạo giải', () => {
  const ok = { startDate: '2026-12-10', endDate: '2026-12-12', registrationDeadline: '2026-12-08' }
  assert.equal(check(ok), '')
  assert.match(check({ ...ok, startDate: '', endDate: '' }), /chọn ngày bắt đầu/)
  assert.match(check({ ...ok, startDate: '2026-11-24', endDate: '2026-11-25', registrationDeadline: '' }), /ít nhất 2 ngày/)
  assert.equal(check({ ...ok, startDate: '2026-11-25', endDate: '2026-11-25', registrationDeadline: '2026-11-23' }), '', 'bắt đầu đúng mốc 2 ngày, hạn đăng ký hôm nay')
  assert.match(check({ ...ok, endDate: '2026-12-09' }), /từ ngày bắt đầu/)
  assert.match(check({ ...ok, endDate: '2027-01-10' }), /tối đa 30 ngày/)
  assert.equal(check({ ...ok, endDate: '2027-01-09' }), '', 'đúng 30 ngày vẫn hợp lệ')
  assert.match(check({ ...ok, registrationDeadline: '2026-12-09' }), /ít nhất 48 giờ/)
  assert.match(check({ ...ok, registrationDeadline: '2026-11-22' }), /quá khứ/)
})

test('giải đấu: sửa giải chỉ chặn quá khứ ở ô vừa đổi', () => {
  const old = { startDate: '2026-11-20', endDate: '2026-11-30', registrationDeadline: '2026-11-18' }
  assert.equal(check(old, { requireDates: false, changed: new Set() }), '', 'giải cũ không đổi ngày vẫn lưu được')
  assert.match(check(old, { requireDates: false, changed: new Set(['startDate']) }), /ít nhất 2 ngày/)
  assert.equal(check({ startDate: '', endDate: '', registrationDeadline: '' }, { requireDates: false, changed: new Set() }), '')
  const oldRule = { startDate: '2026-12-10', endDate: '2026-12-11', registrationDeadline: '2026-12-09' }
  assert.equal(check(oldRule, { requireDates: false, changed: new Set() }), '', 'giải hạn đăng ký 24 giờ theo luật cũ vẫn sửa được tên')
  assert.match(check(oldRule, { requireDates: false, changed: new Set(['registrationDeadline']) }), /ít nhất 48 giờ/)
  assert.match(check({ ...oldRule, registrationDeadline: '2026-12-11' }, { requireDates: false, changed: new Set() }), /trước ngày bắt đầu/)
})

test('giải đấu: BTC chỉ hủy được tới 24 giờ trước hạn đăng ký', () => {
  const deadline = '2026-12-08T00:00:00+07:00'
  assert.equal(canOrganizerCancel(deadline, new Date('2026-12-06T23:59:00+07:00')), true)
  assert.equal(canOrganizerCancel(deadline, new Date('2026-12-07T00:00:00+07:00')), false, 'đúng mốc 24 giờ là khóa')
  assert.equal(canOrganizerCancel(deadline, new Date('2026-12-09T00:00:00+07:00')), false, 'sau hạn đăng ký')
  assert.equal(canOrganizerCancel(null), true, 'không có hạn đăng ký')
})

test('giải đấu: gợi ý thể thức và số trận', () => {
  assert.equal(suggestFormat(8), 'KNOCKOUT')
  assert.equal(suggestFormat(9), 'GROUP_KNOCKOUT')
  assert.equal(estimateMatches('KNOCKOUT', 7), 6)
  assert.equal(estimateMatches('ROUND_ROBIN', 12), 66)
  assert.equal(estimateMatches('GROUP_KNOCKOUT', 9), 12)
  assert.equal(estimateMatches('GROUP_KNOCKOUT', 10), 15)
  assert.equal(estimateMatches('GROUP_KNOCKOUT', 16), 31)
  assert.equal(estimateMatches('GROUP_KNOCKOUT', 32), 63)
  assert.equal(estimateMatches('KNOCKOUT', 1), 0)
})

test('giải đấu: cảnh báo thể thức lệch số người', () => {
  assert.equal(formatWarning('KNOCKOUT', 8), '')
  assert.match(formatWarning('KNOCKOUT', 12), /vòng bảng/)
  assert.match(formatWarning('ROUND_ROBIN', 12), /66 trận/)
  assert.equal(formatWarning('ROUND_ROBIN', 6), '')
  assert.match(formatWarning('GROUP_KNOCKOUT', 6), /loại trực tiếp/)
  assert.equal(formatWarning('GROUP_KNOCKOUT', 0), '')
})

test('giải đấu: đọc thể thức BE trả về', () => {
  assert.equal(normalizeFormat('Knockout'), 'KNOCKOUT')
  assert.equal(normalizeFormat('RoundRobin'), 'ROUND_ROBIN')
  assert.equal(normalizeFormat('GroupKnockout'), 'GROUP_KNOCKOUT')
  assert.equal(normalizeFormat('ROUND_ROBIN'), 'ROUND_ROBIN')
  assert.equal(normalizeFormat(null), '')
  assert.equal(normalizeFormat('Swiss'), '')
})

test('giải đấu: giới hạn số đấu thủ theo thể thức', () => {
  assert.equal(formatError('ROUND_ROBIN', 8), '')
  assert.match(formatError('ROUND_ROBIN', 9), /tối đa 8/)
  assert.match(formatError('ROUND_ROBIN', 2), /ít nhất 3/)
  assert.match(formatError('GROUP_KNOCKOUT', 5), /ít nhất 6/)
  assert.equal(formatError('GROUP_KNOCKOUT', 6), '')
  assert.equal(formatError('KNOCKOUT', 64), '')
  assert.match(formatError('KNOCKOUT', 1), /ít nhất 2/)
})

test('giải đấu: kiểm tra lịch sân yêu cầu', () => {
  const range = { startDate: '2026-12-10', endDate: '2026-12-12' }
  assert.equal(validateSchedule([], range), '')
  const today = '2026-12-01'
  assert.equal(validateSchedule([{ date: '2026-12-10', session: 'MORNING', courtIds: ['c1', 'c2'] }, { date: '2026-12-10', session: 'EVENING', courtIds: ['c1'] }], range, today), '')
  assert.match(validateSchedule([{ date: '2026-12-13', session: 'MORNING', courtIds: ['c1'] }], range, today), /ngoài thời gian/)
  assert.match(validateSchedule([{ date: '2026-12-10', session: 'MORNING', courtIds: [] }], range, today), /chọn ít nhất 1 sân/)
  // Người chơi tạo giải bắt buộc có lịch sân; chủ sân (không required) để trống được
  assert.match(validateSchedule([], range, today, { required: true }), /Chọn ít nhất 1 ngày thi đấu và sân/)
  assert.match(validateSchedule([{ date: '2026-12-10', session: 'MORNING', courtIds: [] }], range, today, { required: true }), /chọn ít nhất 1 sân/)
  assert.equal(validateSchedule([{ date: '2026-12-10', session: 'MORNING', courtIds: ['c1'] }], range, today, { required: true }), '')
  assert.match(validateSchedule([{ date: '2026-12-11', session: 'FULL_DAY', courtIds: ['c1'] }, { date: '2026-12-11', session: 'EVENING', courtIds: ['c2'] }], range, today), /trùng buổi/)
  assert.match(validateSchedule([{ date: '', session: 'MORNING', courtIds: ['c1'] }], range, today), /Chọn ngày/)
  assert.match(validateSchedule([{ date: '2026-12-10', session: 'MORNING', courtIds: ['c1'] }], { startDate: '' }, today), /ngày bắt đầu/)
  assert.equal(validateSchedule([{ date: '2026-12-10', session: 'FULL_DAY', courtIds: ['c1', 'c2', 'c3'] }], { startDate: '2026-12-10', endDate: '' }, today), '', 'giải 1 ngày')
  // Có chọn sân: ngày phải cách hôm nay ít nhất 96 giờ (hôm nay + 4), kể cả khi chế độ test cho giải bắt đầu ngày mai
  const soon = { startDate: '2026-12-02', endDate: '2026-12-06' }
  assert.match(validateSchedule([{ date: '2026-12-04', session: 'MORNING', courtIds: ['c1'] }], soon, today), /quá gần/)
  assert.equal(validateSchedule([{ date: '2026-12-05', session: 'MORNING', courtIds: ['c1'] }], soon, today), '')
})

test('giải đấu: dựng body nhập tỉ số', () => {
  const sets = [{ a: '21', b: '18' }, { a: '', b: '' }, { a: '19', b: '21' }]
  const { payload } = buildScorePayload({ sets })
  assert.deepEqual(payload.sets, [{ setNumber: 1, scoreP1: 21, scoreP2: 18 }, { setNumber: 2, scoreP1: 19, scoreP2: 21 }])
  assert.equal(payload.resultType, 'NORMAL')
  assert.equal(payload.tiebreakP1, null)
  assert.match(buildScorePayload({ sets: [{ a: '', b: '' }] }).error, /ít nhất 1 hiệp/)
  assert.match(buildScorePayload({ resultType: 'WALKOVER' }).error, /xử thắng/)
  assert.deepEqual(buildScorePayload({ resultType: 'WALKOVER', winnerId: 'p1', sets }).payload.sets, [], 'xử thắng không gửi tỉ số')
  assert.match(buildScorePayload({ resultType: 'RETIRED', sets }).error, /bỏ cuộc/)
  assert.equal(buildScorePayload({ resultType: 'RETIRED', sets, winnerId: 'p2' }).payload.winnerId, 'p2')
  const football = buildScorePayload({ sets: [{ a: '1', b: '1' }], tiebreak: { a: '4', b: '3' } }).payload
  assert.equal(football.tiebreakP1, 4)
  assert.match(buildScorePayload({ sets: [{ a: '1', b: '1' }], tiebreak: { a: '3', b: '3' } }).error, /luân lưu/)
  assert.match(buildScorePayload({ sets: [{ a: '-1', b: '2' }] }).error, /âm/)
})

test('giải đấu: khi nào người khiếu nại được chuyển Admin', () => {
  const now = new Date('2026-12-10T12:00:00Z')
  const base = { targetType: 'MATCH', status: 'PENDING', createdAt: '2026-12-10T10:00:00Z' }
  assert.equal(canEscalateComplaint(base, now), false, 'BTC còn trong hạn xử lý')
  assert.equal(canEscalateComplaint({ ...base, createdAt: '2026-12-09T11:00:00Z' }, now), true, 'BTC quá 24 giờ chưa xử lý')
  const decided = { ...base, status: 'REJECTED', organizerDecidedAt: '2026-12-09T13:00:00Z' }
  assert.equal(canEscalateComplaint(decided, now), true, 'trong 24 giờ sau quyết định')
  assert.equal(canEscalateComplaint({ ...decided, organizerDecidedAt: '2026-12-09T11:00:00Z' }, now), false, 'quá 24 giờ sau quyết định')
  assert.equal(canEscalateComplaint({ ...decided, isEscalatedToAdmin: true }, now), false, 'chỉ chuyển 1 lần')
  assert.equal(canEscalateComplaint({ ...decided, targetType: 'BOOKING' }, now), false)
  assert.equal(canEscalateComplaint({ ...base, createdAt: '2026-12-09T11:00:00Z', status: 'WITHDRAWN' }, now), false)
})

test('giải đấu: test tự động luôn chạy luật thật (không đặt biến chế độ test)', () => {
  assert.equal(TEST_RULES, false)
  assert.equal(deadlineForApi('2026-12-08'), '2026-12-08', 'luật thật gửi ngày như cũ')
  assert.equal(deadlineForApi(''), null)
})

test('giải đấu: người chơi cần Fair Play từ mức Admin đặt (mặc định 80) để tổ chức giải', () => {
  assert.equal(organizerBlockReason(80), '')
  assert.equal(organizerBlockReason(100), '')
  assert.match(organizerBlockReason(79.5), /từ 80.*hiện tại 79\.5/)
  assert.match(organizerBlockReason(70), /hiện tại 70/)
  assert.equal(organizerBlockReason(null), '', 'chưa biết điểm thì để BE quyết')
  assert.equal(organizerBlockReason('abc'), '')
})

test('điểm danh: đủ hai bên mới nhập tỉ số, thiếu một bên chỉ xử thắng', () => {
  const a = { id: 'p1', name: 'An' }
  const b = { id: 'p2', name: 'Bình' }
  const list = (x, y) => [{ participantId: 'p1', fullName: 'An', isCheckedIn: x }, { participantId: 'p2', fullName: 'Bình', isCheckedIn: y }]
  assert.equal(checkInGate([a, b], list(true, true)).mode, 'OK')
  const one = checkInGate([a, b], list(true, false))
  assert.equal(one.mode, 'WALKOVER_ONLY')
  assert.equal(one.present[0].id, 'p1')
  assert.match(one.message, /Bình chưa điểm danh/)
  assert.equal(checkInGate([a, b], list(false, false)).mode, 'BLOCKED')
  assert.equal(checkInGate([{ id: '', name: 'An' }, { id: '', name: 'Bình' }], list(true, true)).mode, 'OK', 'thiếu id thì so theo tên')
  assert.equal(checkInGate([a, b], []), null, 'chưa có danh sách thì để BE quyết')
})

test('giải đấu: hình thức đăng ký theo môn', () => {
  // Lấy theo sportType / allowedTeamSizes của GET /master-data/sports, không theo tên môn
  const football = { sportType: 'TEAM', isTeamSport: true, allowedTeamSizes: [5, 7, 11] }
  const racket = { sportType: 'RACKET', isTeamSport: false, allowedTeamSizes: [1, 2] }
  const labels = (sport) => registrationOptions(sport).map((option) => option.label)
  assert.deepEqual(labels(football), ['Đội 5 người', 'Đội 7 người', 'Đội 11 người'])
  assert.deepEqual(labels({ sportType: 'TEAM', isTeamSport: true, allowedTeamSizes: [3, 5] }), ['Đội 3 người', 'Đội 5 người'])
  assert.deepEqual(labels(racket), ['Đấu đơn (cá nhân)', 'Đôi cố định', 'Đôi bốc thăm'])
  // Đồng đội: đội cố định, gửi minTeamSize = số người ra sân
  const seven = registrationOptions(football)[1]
  assert.equal(seven.categoryType, 1)
  assert.equal(seven.teamSize, 7)
  // Môn đơn / đôi: BE tự đặt 2 người, không gửi teamSize
  assert.equal(registrationOptions(racket)[1].teamSize, null)
  // Môn cá nhân hoặc đội (môn mới, luật chung): đủ 3 hình thức
  assert.deepEqual(labels({ sportType: 'INDIVIDUAL', isTeamSport: false, allowedTeamSizes: null }), ['Đấu đơn (cá nhân)', 'Đội / đôi cố định', 'Đôi bốc thăm'])
  // Môn đồng đội chưa có thể thức ghi số người: Ban tổ chức tự nhập số người
  const custom = registrationOptions({ sportType: 'TEAM', isTeamSport: true, allowedTeamSizes: null })
  assert.equal(custom.length, 1)
  assert.equal(custom[0].customTeamSize, true)
  assert.equal(custom[0].categoryType, 1)
  assert.equal(registrationOptions(undefined).length, 3)
  assert.equal(isSinglesOrDoublesSport(racket), true)
  assert.equal(isSinglesOrDoublesSport(football), false)
  assert.equal(isSinglesOrDoublesSport({ allowedTeamSizes: null }), false)
  // Môn vợt chỉ theo sportType: môn cá nhân có thể thức 1 và 2 người vẫn không phải môn vợt
  assert.equal(isSinglesOrDoublesSport({ sportType: 'INDIVIDUAL', allowedTeamSizes: [1, 2] }), false)
})

test('giải đấu: nhãn hình thức đăng ký trên thẻ giải', () => {
  assert.equal(registrationLabel({ categoryType: 'PREMADE_TEAMS', minTeamSize: 7 }), 'Đội 7 người')
  assert.equal(registrationLabel({ categoryType: 1, minTeamSize: 2 }), 'Đôi cố định')
  assert.equal(registrationLabel({ categoryType: 'PREMADE_TEAMS' }), 'Đội / đôi cố định')
  assert.equal(registrationLabel({ categoryType: 'SINGLES', minTeamSize: 5 }), 'Đấu đơn (cá nhân)')
  assert.equal(registrationLabel({ categoryType: 'RANDOM_DOUBLES' }), 'Đôi bốc thăm')
  assert.equal(registrationLabel({}), '')
})

test('giải đấu: chế độ test nhập giờ bắt đầu / hạn đăng ký', () => {
  const now = new Date(2026, 11, 10, 15, 0)
  const base = { startDate: '2026-12-10', startTime: '16:00', registrationDeadline: '2026-12-10', deadlineTime: '15:20' }
  assert.equal(validateTestTimes(base, now), '')
  assert.match(validateTestTimes({ ...base, startTime: '' }, now), /giờ bắt đầu/)
  assert.match(validateTestTimes({ ...base, startTime: '14:30' }, now), /sau lúc này/)
  assert.match(validateTestTimes({ ...base, deadlineTime: '14:50' }, now), /hạn đăng ký phải sau lúc này/)
  assert.match(validateTestTimes({ ...base, deadlineTime: '16:00' }, now), /trước giờ bắt đầu/)
  assert.equal(validateTestTimes({ ...base, registrationDeadline: '' }, now), '')
  // Giờ máy → ISO
  assert.equal(dateTimeForApi('2026-12-10', '16:30'), new Date(2026, 11, 10, 16, 30).toISOString())
  assert.equal(dateTimeForApi('', '16:30'), null)
})

test('BTC tự đặt giờ trận: 5–720 phút, kết thúc sau bắt đầu, bắt đầu ở tương lai', () => {
  const now = new Date(2026, 11, 10, 15, 0)
  const base = { date: '2026-12-10', startTime: '16:00', endTime: '16:50' }
  assert.equal(validateMatchTime(base, now), '')
  assert.match(validateMatchTime({ ...base, endTime: '' }, now), /Nhập giờ/)
  assert.match(validateMatchTime({ ...base, endTime: '15:30' }, now), /kết thúc phải sau/)
  assert.match(validateMatchTime({ ...base, endTime: '16:04' }, now), /5 đến 720/)
  assert.match(validateMatchTime({ ...base, startTime: '14:00' }, now), /sau lúc này/)
  assert.equal(addMinutesToTime('07:00', 50), '07:50')
  assert.equal(addMinutesToTime('23:30', 60), '23:59')
  assert.equal(addMinutesToTime('', 60), '')
})

test('scoreLayout: ô nhập điểm theo thể thức của giải', async () => {
  const { scoreLayout } = await import('../src/CourtOwner/Tournament/tournamentRules.js')
  const row = (a, b) => ({ a: String(a), b: String(b) })

  // Giải chưa có thể thức → null (dùng cách nhập cũ)
  assert.equal(scoreLayout({ scoringMode: 'SETS', maxPeriods: 3 }, []), null)
  assert.equal(scoreLayout(null, []), null)

  // SETS thắng 2 trong 3: luôn 3 ván, thắng 2 ván đầu thì khóa ván 3 và không gửi ván 3
  const sets = { scoringMode: 'SETS', periodLabel: 'Ván', setsToWin: 2, maxPeriods: 3, maxPointsPerPeriod: 30 }
  const empty = scoreLayout(sets, [])
  assert.equal(empty.rows.length, 3)
  assert.equal(empty.items.some((i) => i.locked), false)
  const won = scoreLayout(sets, [row(21, 10), row(21, 15), row(5, 3)])
  assert.deepEqual(won.items.map((i) => i.locked), [false, false, true])
  assert.equal(won.submitRows.length, 2)
  assert.equal(won.maxPoints, 30)
  assert.deepEqual(scoreLayout(sets, [row(21, 10), row(10, 21)]).items.map((i) => i.locked), [false, false, false])

  // TOTAL_SCORE 2 hiệp, 2 hiệp phụ, có luân lưu
  const football = { scoringMode: 'TOTAL_SCORE', periodLabel: 'Hiệp', regularPeriods: 2, extraTimePeriods: 2, allowsPenaltyShootout: true, allowDrawInGroupStage: true }
  assert.equal(scoreLayout(football, []).rows.length, 2)
  // Chưa hòa → không thêm hiệp phụ, bỏ hiệp phụ đang nhập dở khỏi danh sách gửi
  const notTied = scoreLayout(football, [row(2, 1), row(0, 0), row(1, 0)])
  assert.equal(notTied.canAddExtra, false)
  assert.equal(notTied.submitRows.length, 2)
  // Hòa sau hiệp chính → thêm được hiệp phụ; luân lưu chỉ hiện khi nhập hết hiệp phụ mà vẫn hòa
  const tied = scoreLayout(football, [row(1, 0), row(0, 1)])
  assert.equal(tied.canAddExtra, true)
  assert.equal(tied.showShootout, false)
  const afterExtra = scoreLayout(football, [row(1, 0), row(0, 1), row(0, 0), row(1, 1)])
  assert.deepEqual(afterExtra.items.map((i) => i.label), ['Hiệp 1', 'Hiệp 2', 'Hiệp phụ 1', 'Hiệp phụ 2'])
  assert.equal(afterExtra.canAddExtra, false)
  assert.equal(afterExtra.showShootout, true)
  // Vòng bảng được hòa: không hiệp phụ, không luân lưu, ghi nhận hòa
  const group = scoreLayout(football, [row(1, 1), row(0, 0)], { isGroupStage: true })
  assert.equal(group.canAddExtra, false)
  assert.equal(group.showShootout, false)
  assert.equal(group.isDraw, true)
  // Không có hiệp phụ: hòa sau hiệp chính là hiện luân lưu ngay
  assert.equal(scoreLayout({ ...football, extraTimePeriods: 0 }, [row(1, 1), row(0, 0)]).showShootout, true)
})
