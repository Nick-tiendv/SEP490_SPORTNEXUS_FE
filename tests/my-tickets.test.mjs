import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultTicketOf, ticketSearchParams, ticketStatusOf, ticketsOfTab } from '../src/Player/CheckIn/myTickets.js'

const tickets = [
  { ticketType: 'BOOKING', refId: 'b-old', status: 'EXPIRED', qrCode: 'BK-1' },
  { ticketType: 'BOOKING', refId: 'b-used', status: 'CHECKED_IN', qrCode: 'BK-2' },
  { ticketType: 'LFG', refId: 'l-1', status: 'ACTIVE', qrCode: 'LFG-1' },
  { ticketType: 'BOOKING', refId: 'b-split', status: 'PENDING_PAYMENT', qrCode: null },
  { ticketType: 'BOOKING', refId: 'b-next', status: 'ACTIVE', qrCode: 'BK-3' },
  { ticketType: 'TOURNAMENT', refId: 't-1', status: 'CANCELLED', qrCode: 'TN-1', title: 'Giải A' },
]

test('vé của tôi: chia tab theo status BE trả về', () => {
  assert.deepEqual(ticketsOfTab(tickets, 'upcoming').map((t) => t.refId), ['l-1', 'b-split', 'b-next'])
  assert.deepEqual(ticketsOfTab(tickets, 'used').map((t) => t.refId), ['b-used'])
  assert.deepEqual(ticketsOfTab(tickets, 'expired').map((t) => t.refId), ['b-old', 't-1'])
  // ACTIVE vẽ QR rõ, đã dùng / hết hạn làm mờ, chờ góp tiền / đã hủy không vẽ
  assert.equal(ticketStatusOf(tickets[4]).qr, 'clear')
  assert.equal(ticketStatusOf(tickets[1]).qr, 'blur')
  assert.equal(ticketStatusOf(tickets[0]).qr, 'blur')
  assert.equal(ticketStatusOf(tickets[3]).qr, 'none')
  assert.equal(ticketStatusOf(tickets[5]).qr, 'none')
})

test('vé của tôi: sắp tới xếp vé sắp bắt đầu trước, đã dùng xếp vé gần đây trước', () => {
  const list = [
    { refId: 'late', status: 'ACTIVE', startTime: '2026-12-30T10:00:00Z' },
    { refId: 'no-time', status: 'ACTIVE', startTime: null },
    { refId: 'soon', status: 'ACTIVE', startTime: '2026-12-23T10:00:00Z' },
    { refId: 'used-old', status: 'CHECKED_IN', startTime: '2026-12-01T10:00:00Z' },
    { refId: 'used-new', status: 'CHECKED_IN', startTime: '2026-12-20T10:00:00Z' },
  ]
  assert.deepEqual(ticketsOfTab(list, 'upcoming').map((t) => t.refId), ['soon', 'late', 'no-time'])
  assert.deepEqual(ticketsOfTab(list, 'used').map((t) => t.refId), ['used-new', 'used-old'])
})

test('vé của tôi: vé mặc định và tham số URL để mở vé', () => {
  assert.equal(defaultTicketOf(tickets, 'BOOKING').refId, 'b-next', 'ưu tiên vé dùng được')
  assert.equal(defaultTicketOf(tickets, 'TOURNAMENT').refId, 't-1', 'không có vé dùng được thì lấy vé gần nhất')
  assert.equal(defaultTicketOf(tickets, 'LFG').refId, 'l-1')
  assert.equal(defaultTicketOf([], 'LFG'), null)

  const params = ticketSearchParams(tickets[2], new URLSearchParams('type=booking&bookingId=b-old&tab=x'))
  assert.equal(params.get('type'), 'lfg')
  assert.equal(params.get('cardId'), 'l-1')
  assert.equal(params.get('bookingId'), null, 'bỏ id của loại vé cũ')
  assert.equal(params.get('tab'), 'x', 'giữ tham số khác')
  assert.equal(ticketSearchParams(tickets[5], '').get('tournamentId'), 't-1')
  assert.equal(ticketSearchParams({ ticketType: 'OTHER', refId: '1' }, ''), null)
})

test('vé của tôi: chỉ dùng vé đã lưu khi lỗi do mất mạng', async () => {
  const { isOfflineError } = await import('../src/Player/CheckIn/myTickets.js')
  assert.equal(isOfflineError({ status: 0 }), true, 'không tới được máy chủ')
  assert.equal(isOfflineError({ status: 400 }), false, 'lỗi nghiệp vụ vẫn hiện lỗi, không mở vé cũ')
  assert.equal(isOfflineError(new Error('Bạn chưa có đơn đặt sân sắp tới nào.')), false)
})
