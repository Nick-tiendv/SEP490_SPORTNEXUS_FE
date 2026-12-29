import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canRestoreDefault, insertPlaceholder, intentLabel, validateEntry, vnDateKey } from '../src/Admin/AI/aiAdminHelpers.js'
import { formatValue, isToggle } from '../src/Admin/Settings/settingsModel.js'

test('quản lý AI: kiểm tra form theo loại nội dung', () => {
  assert.equal(validateEntry('ANSWER', { title: ' ', content: 'x' }), 'Vui lòng nhập câu hỏi mẫu.')
  assert.equal(validateEntry('ANSWER', { title: 'Hotline?', content: '' }), 'Vui lòng nhập câu trả lời.')
  assert.match(validateEntry('KNOWLEDGE', { title: 'x'.repeat(256), content: 'a' }), /255/)
  assert.match(validateEntry('KNOWLEDGE', { title: 'Ví', content: 'a'.repeat(4001) }), /4\.000/)
  // Câu gợi ý không cần nội dung; tên gọi lời chào bỏ phần "(người dùng không thấy)" trong câu lỗi
  assert.equal(validateEntry('SUGGESTION', { title: 'Tìm sân tối nay', content: '' }), '')
  assert.equal(validateEntry('GREETING', { title: '', content: 'Xin chào' }), 'Vui lòng nhập tên gọi.')
})

test('quản lý AI: chèn số liệu, khôi phục mặc định, nhãn ý định, ngày Việt Nam', () => {
  assert.deepEqual(insertPlaceholder('Nạp từ  Điểm', 'WalletMinDeposit', 7), { text: 'Nạp từ {{WalletMinDeposit}} Điểm', cursor: 27 })
  assert.equal(canRestoreDefault({ content: 'a', defaultContent: null }), false)
  assert.equal(canRestoreDefault({ title: 'Ví', content: 'a', defaultTitle: 'Ví', defaultContent: 'a' }), false)
  assert.equal(canRestoreDefault({ title: 'Ví', content: 'b', defaultTitle: 'Ví', defaultContent: 'a' }), true)
  assert.equal(intentLabel('search_court'), 'Tìm sân')
  assert.equal(intentLabel('NEW_INTENT'), 'NEW_INTENT')
  // 17:30 UTC ngày 31/12 đã là ngày 01/01 ở Việt Nam
  assert.equal(vnDateKey(0, new Date('2026-12-31T17:30:00Z')), '2027-01-01')
})

test('cài đặt hệ thống: quy tắc bật / tắt hiển thị Bật / Tắt', () => {
  const item = { unit: 'bật/tắt' }
  assert.equal(isToggle(item), true)
  assert.equal(formatValue(item, 1), 'Bật')
  assert.equal(formatValue(item, 0), 'Tắt')
})
