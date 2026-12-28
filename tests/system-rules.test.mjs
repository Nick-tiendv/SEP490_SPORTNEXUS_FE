import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RULE_DEFAULTS, formatHours, formatMinutes, getRules, mergeRules } from '../src/utils/systemRules.js'

test('quy tắc hệ thống: chưa tải được thì dùng mặc định của BE', () => {
  assert.equal(getRules(), RULE_DEFAULTS)
  assert.equal(getRules().BookingMaxSlotsPerOrder, 24)
  assert.equal(getRules().BookingCancelPartialRefundPercent, 80)
})

test('quy tắc hệ thống: gộp dữ liệu BE, bỏ giá trị không phải số, giữ key BE không trả', () => {
  const merged = mergeRules({ BookingMaxSlotsPerOrder: 10, LfgLockMinutes: '1440', FairPlayVote1Penalty: 4.5, WalletMinDeposit: null, CommentEditMinutes: 'abc' })
  assert.equal(merged.BookingMaxSlotsPerOrder, 10)
  assert.equal(merged.LfgLockMinutes, 1440)
  assert.equal(merged.FairPlayVote1Penalty, 4.5)
  assert.equal(merged.WalletMinDeposit, RULE_DEFAULTS.WalletMinDeposit)
  assert.equal(merged.CommentEditMinutes, RULE_DEFAULTS.CommentEditMinutes)
  assert.equal(merged.TournamentMaxDays, RULE_DEFAULTS.TournamentMaxDays)
})

test('quy tắc hệ thống: câu chữ giờ / phút', () => {
  assert.equal(formatHours(48), '48 giờ')
  assert.equal(formatHours(72), '3 ngày')
  assert.equal(formatHours(168), '7 ngày')
  assert.equal(formatHours(1.5), '1,5 giờ')
  assert.equal(formatMinutes(30), '30 phút')
  assert.equal(formatMinutes(2880), '48 giờ')
  assert.equal(formatMinutes(90), '90 phút')
})
