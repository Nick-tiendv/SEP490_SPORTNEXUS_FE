import test from 'node:test'
import assert from 'node:assert/strict'
import { isTetSeason } from '../src/components/tetFlowers/tetSeason.js'

test('hoa Tết: chỉ hiện từ 28/12/2026 đến hết 20/02/2027 theo giờ địa phương', () => {
  assert.equal(isTetSeason(new Date(2026, 11, 27, 23, 59)), false)
  assert.equal(isTetSeason(new Date(2026, 11, 28, 0, 0)), true)
  assert.equal(isTetSeason(new Date(2027, 1, 20, 23, 59)), true)
  assert.equal(isTetSeason(new Date(2027, 1, 21, 0, 0)), false)
})

test('hoa Tết: ?hoaTet=1 ép hiện, ?hoaTet=0 ép ẩn', () => {
  assert.equal(isTetSeason(new Date(2026, 5, 1), '1'), true)
  assert.equal(isTetSeason(new Date(2027, 1, 6), '0'), false)
})
