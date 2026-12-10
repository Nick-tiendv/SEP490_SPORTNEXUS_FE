import apiClient from '../apiClient.js'
import { pick, toList, unwrap } from './dashboardApi.js'

const clean = params => Object.fromEntries(Object.entries(params || {}).filter(([, value]) => value !== undefined && value !== null && value !== '' && value !== false))
const path = value => encodeURIComponent(value)
const toNumber = value => (value === undefined || value === null || value === '' || !Number.isFinite(Number(value)) ? null : Number(value))
const asArray = value => (Array.isArray(value) ? value : [])

// ---------- Giao dịch: GET /api/v1/admin/wallets/transactions ----------
export function toTransaction(raw) {
  return {
    id: String(raw?.id ?? ''),
    walletId: String(raw?.walletId ?? ''),
    userId: String(raw?.userId ?? ''),
    fullName: raw?.fullName || '—',
    role: raw?.roleName || '',
    type: String(raw?.type ?? '').toUpperCase(),
    amount: toNumber(raw?.amount) ?? 0,
    balanceChange: toNumber(raw?.balanceChange) ?? 0,
    status: String(raw?.status ?? '').toUpperCase(),
    description: raw?.description || '',
    note: raw?.note || '',
    referenceId: raw?.referenceId || '',
    createdAt: raw?.createdAt || '',
  }
}
// Query: UserId, ReferenceId, MinAmount, Type, Status, From, To, Page, PageSize.
export async function listTransactions(params) {
  const { items, total, totalPages } = toList(unwrap((await apiClient.get('/api/v1/admin/wallets/transactions', { params: clean(params) })).data))
  return { items: items.map(toTransaction), total, totalPages }
}

// ---------- Ví: GET /api/v1/admin/wallets, /{userId} ----------
export function toWallet(raw) {
  return {
    walletId: String(raw?.walletId ?? ''),
    userId: String(raw?.userId ?? ''),
    fullName: raw?.fullName || '—',
    email: raw?.email || '',
    phone: raw?.phone || '',
    role: raw?.roleName || '',
    isActive: raw?.isActive !== false,
    // Ví Nền Tảng (trả tiền bù voucher): âm là đúng thiết kế, không điều chỉnh số dư
    isSystem: raw?.isSystem === true,
    balance: toNumber(raw?.balance) ?? 0,
    frozenBalance: toNumber(raw?.frozenBalance) ?? 0,
    transactionCount: toNumber(raw?.transactionCount) ?? 0,
    lastTransactionAt: raw?.lastTransactionAt || '',
  }
}
// Query: Keyword, Role, Negative, SortBy, Page, PageSize.
export async function listWallets(params) {
  const { items, total, totalPages } = toList(unwrap((await apiClient.get('/api/v1/admin/wallets', { params: clean(params) })).data))
  return { items: items.map(toWallet), total, totalPages }
}
const WALLET_FIELDS = { role: 'roleName' }
// Response chi tiết chưa có mẫu: lấy phần thông tin ví (phẳng hoặc lồng trong `wallet`) và danh sách giao dịch nếu có.
export async function getWallet(userId) {
  const data = unwrap((await apiClient.get(`/api/v1/admin/wallets/${path(userId)}`)).data) || {}
  const base = data.wallet && typeof data.wallet === 'object' ? { ...data, ...data.wallet } : data
  // Chỉ giữ field có thật trong response để không ghi đè dữ liệu dòng danh sách bằng giá trị mặc định.
  const present = Object.entries(toWallet(base)).filter(([key]) => (WALLET_FIELDS[key] || key) in base)
  return { ...Object.fromEntries(present), transactions: asArray(pick(data, 'recentTransactions', 'transactions', 'items')).map(toTransaction) }
}
// amount > 0 cộng tiền, < 0 trừ tiền.
export const adjustWallet = async (userId, { amount, reason }) => unwrap((await apiClient.post(`/api/v1/admin/wallets/${path(userId)}/adjust`, { amount, reason })).data)

// ---------- Thống kê: GET /api/v1/admin/wallets/statistics?from&to ----------
// bookingRefunds / byDay.refunds: chỉ hoàn tiền đặt sân. Tách riêng: withdrawalReturns (trả lại rút tiền bị từ chối / hủy),
// promotionRefunds (hoàn gói đẩy tin), tournamentRentalRefunds (hoàn tiền thuê sân giải). Ví hệ thống không tính vào số ví / ví âm.
const STAT_KEYS = ['walletCount', 'totalBalance', 'totalFrozenBalance', 'negativeWallets', 'negativeAmount', 'bookingEscrowHeld', 'prizeFundsHeld', 'totalDeposits', 'bookingGrossValue', 'bookingRefunds', 'withdrawalReturns', 'promotionRefunds', 'tournamentRentalRefunds', 'ownerBookingEarnings', 'platformRevenue', 'bookingCommissionRevenue', 'promotionRevenue', 'ownerCancelPenaltyRevenue', 'currentBookingFeePercent', 'withdrawalsCompleted', 'withdrawalsPending', 'pendingDeposits', 'tournamentFeesToOwners', 'prizesPaid', 'adminAdjustments']
export async function getWalletStatistics({ from, to } = {}) {
  const data = unwrap((await apiClient.get('/api/v1/admin/wallets/statistics', { params: clean({ from, to }) })).data) || {}
  return {
    ...Object.fromEntries(STAT_KEYS.map(key => [key, toNumber(data[key])])),
    // false: Admin chỉ được trừ tiền ví (cộng tay bị tắt trên server thật)
    allowAdminCredit: data.allowAdminCredit !== false,
    byDay: asArray(data.byDay).map(day => ({
      date: day.date,
      deposits: toNumber(day.deposits) ?? 0,
      bookingGrossValue: toNumber(day.bookingGrossValue) ?? 0,
      refunds: toNumber(day.refunds) ?? 0,
      ownerEarnings: toNumber(day.ownerEarnings) ?? 0,
    })),
  }
}

// ---------- Cài đặt hoa hồng & đối soát ----------
export async function getCommissionSetting() {
  const data = unwrap((await apiClient.get('/api/v1/admin/wallets/settings/commission')).data) || {}
  return { bookingFeePercent: toNumber(data.bookingFeePercent), updatedAt: data.updatedAt || '' }
}
export const updateCommissionSetting = async bookingFeePercent => unwrap((await apiClient.put('/api/v1/admin/wallets/settings/commission', { bookingFeePercent })).data)
export const runSettlements = async () => unwrap((await apiClient.post('/api/v1/admin/wallets/settlements/run')).data)

// ---------- Rút tiền: GET /api/v1/admin/withdrawals ----------
// Chưa có response mẫu (danh sách rỗng) nên thử vài tên field phổ biến.
export function toWithdrawal(raw) {
  return {
    id: String(pick(raw, 'id', 'withdrawalId') ?? ''),
    userId: String(pick(raw, 'userId', 'user.id') ?? ''),
    fullName: pick(raw, 'fullName', 'userName', 'accountName', 'user.fullName') || '—',
    email: pick(raw, 'email', 'userEmail', 'accountEmail', 'user.email') || '',
    role: pick(raw, 'roleName', 'role') || '',
    phone: pick(raw, 'phone') || '',
    amount: toNumber(pick(raw, 'amount')) ?? 0,
    // Người chơi rút có phí: Admin chuyển netAmount (= amount - fee)
    fee: toNumber(pick(raw, 'fee')) ?? 0,
    netAmount: toNumber(pick(raw, 'netAmount')) ?? toNumber(pick(raw, 'amount')) ?? 0,
    // Cảnh báo trước khi chuyển: tài khoản bị khóa / có cơ sở tạm ngưng thì BE chặn "Đã chuyển";
    // holderMatchesKyc = false: tên chủ TK khác tên eKYC (vẫn cho chuyển), null = chưa eKYC
    userIsActive: pick(raw, 'userIsActive') !== false,
    facilitySuspended: pick(raw, 'facilitySuspended') === true,
    holderMatchesKyc: pick(raw, 'holderMatchesKyc') ?? null,
    processedByName: pick(raw, 'processedByName') || '',
    status: String(pick(raw, 'status') ?? 'PENDING').toUpperCase(),
    bankName: pick(raw, 'bankName', 'bank.name', 'bankCode') || '',
    bankAccountNumber: pick(raw, 'bankAccountNumber', 'accountNumber', 'bankAccountNo', 'bank.accountNumber') || '',
    bankAccountName: pick(raw, 'bankAccountName', 'accountHolderName', 'bankAccountHolder', 'bank.accountName') || '',
    // Mã BIN (VietQR): không có thì chỉ chuyển tay được, không chuyển tự động qua PayOS
    bankBin: pick(raw, 'bankBin') || '',
    // Id lệnh chi PayOS (chỉ có khi chuyển tự động)
    payoutId: pick(raw, 'payoutId') || '',
    bankTransactionRef: pick(raw, 'bankTransactionRef', 'transactionRef') || '',
    rejectReason: pick(raw, 'rejectReason', 'rejectedReason', 'reason') || '',
    createdAt: pick(raw, 'createdAt', 'requestedAt') || '',
    processedAt: pick(raw, 'processedAt', 'completedAt', 'reviewedAt', 'updatedAt') || '',
  }
}
// Query: Status, Keyword, UserId, FromDate, ToDate (ngày gửi yêu cầu, giờ VN), Page, PageSize.
export async function listWithdrawals(params) {
  const { items, total, totalPages } = toList(unwrap((await apiClient.get('/api/v1/admin/withdrawals', { params: clean(params) })).data))
  return { items: items.map(toWithdrawal), total, totalPages }
}
// bankTransactionRef bắt buộc (≤ 100 ký tự), không được trùng mã của yêu cầu đã chuyển khác.
export const completeWithdrawal = async (id, bankTransactionRef) => unwrap((await apiClient.patch(`/api/v1/admin/withdrawals/${path(id)}/complete`, { bankTransactionRef })).data)
// POST /api/v1/admin/withdrawals/{id}/payout — chi hộ qua PayOS (số tiền = amount - fee).
// 200 = đã có kết quả (thành công hoặc thất bại, đọc status), 202 = đang chờ PayOS (PROCESSING, job hỏi lại mỗi 2 phút).
// 502 = PayOS từ chối, 503 = chưa cấu hình chi hộ: yêu cầu vẫn PENDING, chuyển tay được. Trả { status, message }.
export async function payoutWithdrawal(id) {
  const body = (await apiClient.post(`/api/v1/admin/withdrawals/${path(id)}/payout`)).data
  const data = unwrap(body)
  return { status: String(data?.status || '').toUpperCase(), message: body?.message || '' }
}
export const rejectWithdrawal = async (id, reason) => unwrap((await apiClient.patch(`/api/v1/admin/withdrawals/${path(id)}/reject`, { reason: reason || null })).data)

// ---------- Đối soát ví (chỉ đọc): GET /api/v1/admin/wallets/reconciliation?userId&includeAll ----------
// Balance so với tổng giao dịch, FrozenBalance so với tiền đang giữ thật, ví âm. Mặc định chỉ trả ví có vấn đề.
// Response: checkedAt, totalWallets, mismatchedWallets, warningWallets, totalBalanceDifference, totalFrozenDifference,
// wallets[{ walletId, userId, fullName, email, roleName, balance, ledgerBalance, balanceDifference, frozenBalance,
//   expectedFrozenBalance, frozenDifference, holdings{ bookingHeld, lfgHeld, tournamentFeesHeld, prizeFundHeld, pendingWithdrawals },
//   transactionCount, issues[{ code, severity (ERROR | WARNING), message, expected, actual, difference }] }]
export async function getWalletReconciliation({ userId, includeAll } = {}) {
  const data = unwrap((await apiClient.get('/api/v1/admin/wallets/reconciliation', { params: clean({ userId, includeAll }) })).data) || {}
  return { ...data, wallets: asArray(data.wallets) }
}
