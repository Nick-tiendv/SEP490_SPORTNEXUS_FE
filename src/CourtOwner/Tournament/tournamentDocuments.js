// Hồ sơ giải theo ô (RULES | STAFF_LIST | PLAN | CONTRACT). value của form = { [type]: { url, fileName, size } }.

// Giải đã lưu (tournamentDocuments(detail)) → value của ô
export const documentsToValue = (documents) =>
  Object.fromEntries((documents || []).filter((doc) => doc?.type && doc?.url).map((doc) => [doc.type, { url: doc.url, fileName: doc.fileName || '', size: 0 }]))

// value → trường documents gửi khi tạo / sửa giải (toàn bộ danh sách; ô bỏ khỏi mảng = xóa)
export const documentsPayload = (value) =>
  Object.entries(value || {}).filter(([, doc]) => doc?.url).map(([type, doc]) => ({ type, url: doc.url, fileName: doc.fileName || null }))

// Kiểm tra trước khi gửi: thiếu Điều lệ / thiếu hợp đồng khi Ban tổ chức không phải chủ sân
export const missingDocumentError = (value, { contractRequired = false } = {}) => {
  if (!value?.RULES?.url) return 'Vui lòng nộp file Điều lệ giải (PDF, điền theo file mẫu).'
  if (contractRequired && !value?.CONTRACT?.url) return 'Vui lòng nộp Hợp đồng thuê sân (bắt buộc khi Ban tổ chức không phải chủ sân của cơ sở).'
  return ''
}
