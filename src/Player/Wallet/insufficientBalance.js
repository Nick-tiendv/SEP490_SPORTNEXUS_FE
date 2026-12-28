// Ví không đủ Điểm (BE trả errorCode INSUFFICIENT_BALANCE + errorDetail { required, balance, shortfall, topUpShortfall, topUpFull }).
// Popup cho chọn "Nạp phần thiếu" / "Thanh toán toàn bộ bằng chuyển khoản" → mở PayOS. Quay về trang cũ (?resume=1)
// thì <InsufficientBalanceListener /> chờ tiền vào ví rồi tự gọi lại thao tác đã lưu trong sessionStorage.
import { toast } from 'sonner'
import { createDeposit } from '../../api/player/walletApi.js'
import { getRules } from '../../utils/systemRules.js'

export const INSUFFICIENT_BALANCE = 'INSUFFICIENT_BALANCE'
export const ASK_EVENT = 'snx_insufficient_balance_ask'
export const PENDING_KEY = 'snx_topup_resume'

export const isInsufficientBalance = (error) => error?.errorCode === INSUFFICIENT_BALANCE

// Số liệu cho popup; thiếu errorDetail thì tính từ required / balance nếu có
export function topUpInfoOf(detail = {}) {
  const required = Number(detail.required) || 0
  const balance = Number(detail.balance) || 0
  const shortfall = Number(detail.shortfall) || Math.max(0, required - balance)
  const minDeposit = Number(detail.minDeposit) || getRules().WalletMinDeposit
  return {
    required,
    balance,
    shortfall,
    topUpShortfall: Number(detail.topUpShortfall) || Math.max(minDeposit, shortfall),
    topUpFull: Number(detail.topUpFull) || Math.max(minDeposit, required),
  }
}

// Mở popup, trả 'shortfall' | 'full' | null (Hủy)
export function askTopUp(detail, message = '') {
  return new Promise((resolve) => {
    window.dispatchEvent(new CustomEvent(ASK_EVENT, { detail: { info: topUpInfoOf(detail), message, resolve } }))
  })
}

// Tạo lệnh nạp PayOS, lưu thao tác cần làm lại rồi chuyển sang trang thanh toán PayOS (cùng tab)
export async function startTopUpAndResume(amount, pending) {
  const url = new URL(window.location.href)
  url.searchParams.delete('resume')
  const back = (value) => { const u = new URL(url); u.searchParams.set('resume', value); return u.toString() }
  const deposit = await createDeposit({ amount, returnUrl: back('1'), cancelUrl: back('cancel') })
  if (!deposit?.checkoutUrl || !deposit?.orderCode) throw new Error('Không tạo được link thanh toán PayOS.')
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ ...pending, orderCode: String(deposit.orderCode), returnPath: url.pathname + url.search, at: Date.now() }))
  } catch { /* không lưu được: vẫn nạp tiền, người dùng tự thao tác lại */ }
  window.location.assign(deposit.checkoutUrl)
}

// Dùng trong catch của các thao tác trừ / giữ Điểm. Trả true nếu đã xử lý lỗi thiếu tiền (không cần toast lỗi nữa).
// pending: { action, ...tham số } để gọi lại sau khi nạp (xem RESUME_ACTIONS trong InsufficientBalanceListener).
export async function handleInsufficientBalance(error, pending) {
  if (!isInsufficientBalance(error)) return false
  const choice = await askTopUp(error.errorDetail, error.message)
  if (!choice) return true
  const info = topUpInfoOf(error.errorDetail)
  try {
    await startTopUpAndResume(choice === 'full' ? info.topUpFull : info.topUpShortfall, pending)
  } catch (err) {
    toast.error(err?.message || 'Không tạo được lệnh nạp tiền.')
  }
  return true
}
