import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '../../context/authContext.js'
import { cancelDeposit, DEPOSIT_STATUS, getDepositByOrderCode, normalizeDepositStatus } from '../../api/player/walletApi.js'
import { createBooking, joinBooking, payRemainingBooking } from '../../api/player/bookingApi.js'
import { acceptLfgInvitation, claimLfgSlot, createLfg } from '../../api/player/lfgApi.js'
import { confirmAiLfg } from '../../api/player/aiApi.js'
import { ASK_EVENT, PENDING_KEY } from './insufficientBalance.js'

const FLASH_KEY = 'snx_topup_flash'
const POLL_MS = 2000
const POLL_TRIES = 30 // ~1 phút
const RESUME_PARAMS = ['resume', 'code', 'id', 'cancel', 'status', 'orderCode']
const vnd = (value) => `${new Intl.NumberFormat('vi-VN').format(Number(value) || 0)} Điểm`

// Thao tác được gọi lại sau khi nạp xong (cùng tham số đã lưu)
const RESUME_ACTIONS = {
  CREATE_BOOKING: [(p) => createBooking(p.body), 'Đặt sân thành công.'],
  JOIN_BOOKING: [(p) => joinBooking(p.bookingId), 'Đã góp tiền.'],
  PAY_REMAINING: [(p) => payRemainingBooking(p.bookingId), 'Đã trả nốt, đơn đặt sân đã được xác nhận.'],
  CREATE_LFG: [(p) => createLfg(p.body), 'Đã đăng kèo.'],
  CLAIM_LFG: [(p) => claimLfgSlot(p.cardId, p.body), 'Đã nhận suất kèo.'],
  ACCEPT_LFG_INVITATION: [(p) => acceptLfgInvitation(p.cardId), 'Đã xác nhận lời mời vào kèo.'],
  AI_LFG: [(p) => confirmAiLfg(p.messageId, p.body), 'Đã mở kèo.'],
}

const readPending = () => {
  try { return JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null') } catch { return null }
}
const clearPending = () => { try { sessionStorage.removeItem(PENDING_KEY) } catch { /* bỏ qua */ } }
const cleanUrl = () => {
  const url = new URL(window.location.href)
  RESUME_PARAMS.forEach((key) => url.searchParams.delete(key))
  return url.pathname + url.search + url.hash
}
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms) })

// Popup "Không đủ Điểm" + tự gọi lại thao tác sau khi nạp PayOS (góp ý 27/11, mục 3.4)
export default function InsufficientBalanceListener() {
  const { role } = useAuth()
  const [ask, setAsk] = useState(null)
  // Vừa quay về từ PayOS đã trả tiền: hiện màn chờ ngay từ lần render đầu
  const [resuming] = useState(() => typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('resume') === '1' && Boolean(readPending()?.orderCode))
  const started = useRef(false)

  useEffect(() => {
    const onAsk = (event) => setAsk(event.detail)
    window.addEventListener(ASK_EVENT, onAsk)
    return () => window.removeEventListener(ASK_EVENT, onAsk)
  }, [])

  // Thông báo kết quả để lại trước lần tải lại trang
  useEffect(() => {
    let flash = null
    try { flash = JSON.parse(sessionStorage.getItem(FLASH_KEY) || 'null'); sessionStorage.removeItem(FLASH_KEY) } catch { /* bỏ qua */ }
    if (flash?.message) toast[flash.type === 'error' ? 'error' : 'success'](flash.message, { duration: 8000 })
  }, [])

  // Quay về từ PayOS: ?resume=1 (đã trả) hoặc ?resume=cancel (hủy)
  useEffect(() => {
    if (role !== 'Player' || started.current) return
    const resume = new URLSearchParams(window.location.search).get('resume')
    const pending = readPending()
    if (!resume || !pending?.orderCode) return
    started.current = true
    // Xong: để lại thông báo rồi tải lại trang (thành công và có donePath thì sang trang đó, vd danh sách kèo của tôi)
    const finish = (type, message) => {
      clearPending()
      try { if (message) sessionStorage.setItem(FLASH_KEY, JSON.stringify({ type, message })) } catch { /* bỏ qua */ }
      window.location.replace(type === 'success' && pending.donePath ? pending.donePath : cleanUrl())
    }
    if (resume === 'cancel') {
      cancelDeposit(pending.orderCode).catch(() => {}).finally(() => finish('error', 'Đã hủy nạp tiền.'))
      return
    }
    ;(async () => {
      let status = DEPOSIT_STATUS.PENDING
      for (let i = 0; i < POLL_TRIES && status === DEPOSIT_STATUS.PENDING; i += 1) {
        try { status = normalizeDepositStatus((await getDepositByOrderCode(pending.orderCode))?.status) } catch { /* thử lại */ }
        if (status === DEPOSIT_STATUS.PENDING) await wait(POLL_MS)
      }
      if (status !== DEPOSIT_STATUS.SUCCESS) {
        finish('error', status === DEPOSIT_STATUS.PENDING
          ? 'Chưa nhận được tiền nạp. Khi tiền vào ví, bạn hãy thao tác lại.'
          : 'Lệnh nạp tiền không thành công.')
        return
      }
      const [run, okMessage] = RESUME_ACTIONS[pending.action] || []
      if (!run) { finish('success', 'Đã nạp tiền vào ví.'); return }
      try {
        const result = await run(pending)
        finish('success', `Đã nạp tiền vào ví. ${result?.message || okMessage}`)
      } catch (err) {
        finish('error', `${err?.message || 'Không thực hiện được thao tác.'} Tiền đã nạp vào ví, bạn có thể chọn ca / kèo khác.`)
      }
    })()
  }, [role])

  const choose = (choice) => {
    ask?.resolve(choice)
    setAsk(null)
  }

  if (resuming && role === 'Player') {
    return (
      <div className="snx-modal-backdrop" role="presentation">
        <div className="snx-modal" role="status" aria-live="polite">
          <h2 className="snx-card-title">Đang xác nhận tiền nạp…</h2>
          <p className="snx-muted" style={{ margin: '8px 0 0' }}>Tiền vào ví xong hệ thống sẽ tự thực hiện lại thao tác của bạn. Vui lòng không đóng trang.</p>
        </div>
      </div>
    )
  }
  if (!ask) return null
  const { info } = ask
  return (
    <div className="snx-modal-backdrop" role="presentation">
      <div className="snx-modal" role="dialog" aria-modal="true" aria-labelledby="topup-title">
        <div className="snx-modal-head">
          <h2 id="topup-title" className="snx-card-title">Không đủ Điểm</h2>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" aria-label="Đóng" onClick={() => choose(null)}><span className="material-symbols-outlined">close</span></button>
        </div>
        <p style={{ margin: 0, lineHeight: 1.6 }}>
          Bạn đang thiếu <strong>{vnd(info.shortfall)}</strong> (cần {vnd(info.required)}, đang có {vnd(info.balance)}).
          Bạn muốn nạp thêm phần thiếu hay thanh toán toàn bộ bằng chuyển khoản?
        </p>
        <p className="snx-muted" style={{ fontSize: 12.5, margin: '8px 0 0' }}>
          Ca / suất không được giữ trong lúc chuyển khoản. Link PayOS hết hạn sau 15 phút; nạp xong hệ thống tự thực hiện lại.
        </p>
        <div className="snx-modal-foot">
          <button type="button" className="snx-btn snx-btn--secondary" onClick={() => choose(null)}>Hủy</button>
          <button type="button" className="snx-btn snx-btn--secondary" onClick={() => choose('full')}>Thanh toán toàn bộ ({new Intl.NumberFormat('vi-VN').format(info.topUpFull)} đ)</button>
          <button type="button" className="snx-btn snx-btn--primary" onClick={() => choose('shortfall')}>Nạp phần thiếu ({new Intl.NumberFormat('vi-VN').format(info.topUpShortfall)} đ)</button>
        </div>
      </div>
    </div>
  )
}
