// Ngân hàng nhận tiền rút kèm mã BIN theo danh sách VietQR (napas). BE chưa có endpoint trả danh sách này.
// Lưu bankBin cùng tài khoản thì Admin chuyển tự động qua PayOS được; không có BIN thì chỉ chuyển tay.
export const VIETQR_BANKS = [
  { bin: '970436', name: 'Vietcombank' },
  { bin: '970415', name: 'VietinBank' },
  { bin: '970418', name: 'BIDV' },
  { bin: '970405', name: 'Agribank' },
  { bin: '970407', name: 'Techcombank' },
  { bin: '970422', name: 'MB Bank' },
  { bin: '970416', name: 'ACB' },
  { bin: '970432', name: 'VPBank' },
  { bin: '970423', name: 'TPBank' },
  { bin: '970403', name: 'Sacombank' },
  { bin: '970441', name: 'VIB' },
  { bin: '970437', name: 'HDBank' },
  { bin: '970443', name: 'SHB' },
  { bin: '970448', name: 'OCB' },
  { bin: '970426', name: 'MSB' },
  { bin: '970440', name: 'SeABank' },
  { bin: '970431', name: 'Eximbank' },
  { bin: '970449', name: 'LPBank' },
  { bin: '970428', name: 'Nam A Bank' },
  { bin: '970409', name: 'Bac A Bank' },
]

const normalize = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '')

// Tài khoản đã lưu: ưu tiên bankBin của BE, chưa có thì đoán theo tên ngân hàng (dữ liệu lưu trước khi có BIN).
export const findVietqrBank = ({ bankBin, bankName } = {}) =>
  VIETQR_BANKS.find(bank => bank.bin === bankBin) ||
  VIETQR_BANKS.find(bank => normalize(bank.name) === normalize(bankName)) ||
  null
