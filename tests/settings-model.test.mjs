import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  durationHint, fieldError, matchesQuery, parseInput, refundPreview, sectionsOf, sessionPreview, starPreview, toText,
} from '../src/Admin/Settings/settingsModel.js'

const item = (over = {}) => ({ key: 'X', label: 'Quy tắc', unit: 'phút', value: 30, defaultValue: 30, min: 1, max: 100, isInteger: true, ...over })
const values = (map) => (key) => map[key]

test('cài đặt hệ thống: key chưa khai báo mục con đưa vào "Khác", bỏ mục rỗng, nhóm không có mục con thì một mục', () => {
  const sections = sectionsOf({ group: 'FAIR_PLAY', items: [item({ key: 'FairPlayVote1Penalty' }), item({ key: 'FairPlayNewKey' })] })
  assert.deepEqual(sections.map((s) => [s.id, s.items.map((i) => i.key)]), [
    ['stars', ['FairPlayVote1Penalty']], ['other', ['FairPlayNewKey']],
  ])
  assert.deepEqual(sectionsOf({ group: 'WALLET', items: [item()] }).map((s) => s.id), ['all'])
})

test('cài đặt hệ thống: nhóm Elo chia 5 mục con theo tài liệu', () => {
  const sections = sectionsOf({ group: 'ELO', items: ['EloRankGold', 'EloStartMax', 'EloScale', 'EloProMinMatches', 'SkillFeedbackThreshold'].map((key) => item({ key })) })
  assert.deepEqual(sections.map((s) => [s.id, s.items.map((i) => i.key)]), [
    ['ranks', ['EloRankGold']], ['start', ['EloStartMax']], ['match', ['EloScale']],
    ['leaderboard', ['EloProMinMatches']], ['skill', ['SkillFeedbackThreshold']],
  ])
})

test('cài đặt hệ thống: đọc ô nhập theo đơn vị và kiểm tra min / max / số nguyên', () => {
  const money = item({ unit: 'Điểm', min: 0, max: 50000000 })
  assert.equal(parseInput(money, '10.000'), 10000)
  assert.equal(toText(money, 10000), '10.000')
  assert.equal(parseInput(item({ isInteger: false }), '1,5'), 1.5)
  assert.equal(toText(item({ isInteger: false }), 1.5), '1,5')
  assert.equal(fieldError(item(), ''), 'Vui lòng nhập giá trị.')
  assert.equal(fieldError(item(), 'abc'), 'Giá trị không hợp lệ.')
  assert.equal(fieldError(item(), '2,5'), 'Chỉ nhập số nguyên.')
  assert.equal(fieldError(item(), '101'), 'Giá trị phải từ 1 phút đến 100 phút.')
  assert.equal(fieldError(item(), '50'), null)
})

test('cài đặt hệ thống: quy đổi thời lượng và tìm kiếm không dấu', () => {
  assert.equal(durationHint(item(), 2880), '= 48 giờ')
  assert.equal(durationHint(item(), 90), '= 1 giờ 30 phút')
  assert.equal(durationHint(item({ unit: 'giờ' }), 168), '= 7 ngày')
  assert.equal(durationHint(item(), 45), '')
  assert.ok(matchesQuery(item({ label: 'Mốc hoàn một phần' }), 'hoan mot'))
  assert.ok(matchesQuery(item({ key: 'BookingCancelLateRefundHours' }), 'latere'))
  assert.ok(!matchesQuery(item({ label: 'Phí rút' }), 'hoàn'))
})

test('cài đặt hệ thống: khối xem trước báo lỗi đúng câu của BE', () => {
  const refund = { BookingCancelFullRefundDays: 7, BookingCancelPartialRefundDays: 3, BookingCancelLateRefundHours: 48, BookingCancelPartialRefundPercent: 80, BookingCancelLateRefundPercent: 50 }
  assert.equal(refundPreview(values(refund)).error, '')
  assert.deepEqual(refundPreview(values(refund)).tiers.map((t) => t.percent), [100, 80, 50, 0])
  assert.match(refundPreview(values({ ...refund, BookingCancelLateRefundHours: 72 })).error, /Mốc hủy phải giảm dần/)
  assert.match(refundPreview(values({ ...refund, BookingCancelLateRefundPercent: 90 })).error, /không được nhỏ hơn/)

  const sessions = { TournamentMorningStartHour: 6, TournamentAfternoonStartHour: 12, TournamentEveningStartHour: 18, TournamentEveningEndHour: 22 }
  assert.equal(sessionPreview(values(sessions)).error, '')
  assert.match(sessionPreview(values({ ...sessions, TournamentEveningStartHour: 12 })).error, /phải tăng dần/)

  const stars = { FairPlayVote1Penalty: 5, FairPlayVote2Penalty: 2, FairPlayVote4Bonus: 1, FairPlayVote5Bonus: 2 }
  assert.deepEqual(starPreview(values(stars)).stars.map((s) => s.delta), [-5, -2, 0, 1, 2])
  assert.match(starPreview(values({ ...stars, FairPlayVote1Penalty: 1 })).error, /Phiếu 1 sao/)
})
