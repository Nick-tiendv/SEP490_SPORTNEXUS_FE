// SplitPayment.jsx — Xác Nhận Đặt Sân, Thanh Toán Ví / PayOS VietQR & Xuất Vé QR Check-In Cố Định
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { uid, nowMs } from '../../../utils/ids.js'
import { vnClock } from '../../../utils/vnTime.js'
import { confirmDialog } from '../../../components/common/confirm.js'
import { toast } from 'sonner'
import { useLocation, useNavigate } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { initialsOf, useCurrentUser } from '../../../hooks/useCurrentUser.js'
import {
  createBooking,
  getBookingQrTicket,
  getCourtSlots,
  lookupAccountByPhone,
  payRemainingBooking,
  addBookingParticipants,
  getCancellationReasons,
  cancelBooking,
  getBookingById,
  saveBookingSessionWindow,
  holdBookingSlots,
  releaseBookingHold,
} from '../../../api/player/bookingApi.js'
import { cancelLfg, describeLfgCancelResult } from '../../../api/player/lfgApi.js'
import { LFG_POLICY, lfgRefundTier } from '../../LFG/lfgPolicy.js'
import {
  getWallet,
  getWalletVouchers,
  VOUCHER_STATUS,
  createDeposit,
  getDepositByOrderCode,
  cancelDeposit,
  normalizeDepositStatus,
  savePendingDeposit,
  clearPendingDeposit,
  DEPOSIT_STATUS,
  DEPOSIT_MIN,
  DEPOSIT_MAX,
} from '../../../api/player/walletApi.js'
import { eloText, fairPlayScoreOf, usePlayerStanding } from '../../../hooks/usePlayerStanding.js'
import { RECURRING_CANCEL_LOCKED_TEXT, bulkDiscount, isRecurringCancelLocked } from '../Recurring/recurringBooking.js'
import { BulkDiscountNote } from '../Recurring/BulkDiscount.jsx'
import { parseVnTime, secondsUntil, splitShares } from '../splitBooking.js'
import { confirmNoScheduleConflict } from '../scheduleConflicts.js'
import { askTopUp, handleInsufficientBalance, isInsufficientBalance, topUpInfoOf } from '../../Wallet/insufficientBalance.js'
import './SplitPayment.css'

function findSubCourtId(state) {
  if (!state) return null
  const isGuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (state.subCourtId && isGuidRegex.test(state.subCourtId)) return state.subCourtId

  // Nếu state.courtId là GUID hợp lệ
  if (state.courtId && isGuidRegex.test(state.courtId)) {
    return state.courtId
  }
  return null
}

// Gom đầy đủ dải các ca sân đã chọn (ví dụ 2 ca 1 tiếng liên tiếp 20:00-21:00 + 21:00-22:00 => 20:00 - 22:00)
function resolveSelectedSlotWindow(slots, anchorSlot, actualCourtId, state) {
  if (!Array.isArray(slots) || !anchorSlot) return { ok: false }
  const isGuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  const isBookable = (item) =>
    Boolean(item && !item.isPast && item.isBookable !== false && String(item.status || 'available').toLowerCase() === 'available')
  const formatHHMM = vnClock
  const formatSlotSpans = (list) => {
    if (!Array.isArray(list) || list.length === 0) return ''
    const ordered = [...list].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    const spans = []
    let curStart = ordered[0].startTime
    let curEnd = ordered[0].endTime
    for (let i = 1; i < ordered.length; i += 1) {
      const next = ordered[i]
      const contiguous = next.startTime === curEnd || new Date(next.startTime).getTime() === new Date(curEnd).getTime()
      if (contiguous) {
        curEnd = next.endTime
      } else {
        spans.push(`${formatHHMM(curStart)} - ${formatHHMM(curEnd)}`)
        curStart = next.startTime
        curEnd = next.endTime
      }
    }
    spans.push(`${formatHHMM(curStart)} - ${formatHHMM(curEnd)}`)
    return spans.join(', ')
  }

  const sorted = [...slots].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
  const rawIds =
    Array.isArray(state?.courtSlotIds) && state.courtSlotIds.length > 0
      ? state.courtSlotIds
      : Array.isArray(state?.selectedSlots)
      ? state.selectedSlots.map((x) => x?.id)
      : []
  const requestedIds = rawIds.filter(
    (id) => typeof id === 'string' && isGuidRegex.test(id) && id !== actualCourtId && id !== state?.courtId
  )
  const matchedRequested = requestedIds.map((id) => sorted.find((x) => x.id === id)).filter(Boolean)

  const anchorMs = new Date(anchorSlot.endTime).getTime() - new Date(anchorSlot.startTime).getTime()
  const singleSlotHours = anchorMs > 0 ? anchorMs / (1000 * 60 * 60) : 1

  let parsedRangeHours = 0
  const rangeMatch = String(state?.slot || '').match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/)
  if (rangeMatch) {
    const startMin = Number(rangeMatch[1]) * 60 + Number(rangeMatch[2])
    const endMin = Number(rangeMatch[3]) * 60 + Number(rangeMatch[4])
    if (endMin > startMin) parsedRangeHours = (endMin - startMin) / 60
  }

  const requestedHours =
    Number(state?.hours) || parsedRangeHours || (state?.slotCount ? Number(state.slotCount) : singleSlotHours)
  const slotsFromHours = singleSlotHours > 0 ? Math.max(1, Math.round(requestedHours / singleSlotHours)) : 1
  const isMultiCourtSelection = requestedIds.length > matchedRequested.length && matchedRequested.length > 0
  const desiredSlotCount = isMultiCourtSelection
    ? matchedRequested.length
    : Math.max(matchedRequested.length, Number(state?.numberOfSlots) || 1, slotsFromHours)

  let selectedGroup = []
  if (matchedRequested.length >= desiredSlotCount && matchedRequested.some((x) => x.id === anchorSlot.id)) {
    selectedGroup = [...matchedRequested].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    )
  } else {
    selectedGroup = [anchorSlot]
    let cursor = anchorSlot
    while (selectedGroup.length < desiredSlotCount) {
      const next = sorted.find(
        (x) =>
          !selectedGroup.some((picked) => picked.id === x.id) &&
          (x.startTime === cursor.endTime || new Date(x.startTime).getTime() === new Date(cursor.endTime).getTime())
      )
      if (!next) break
      selectedGroup.push(next)
      cursor = next
    }
  }

  if (selectedGroup.length < desiredSlotCount || !selectedGroup.every(isBookable)) {
    return { ok: false }
  }

  const finalSlotIds = isMultiCourtSelection ? requestedIds : selectedGroup.map((x) => x.id)
  const displayRange = isMultiCourtSelection && state?.slot ? state.slot : formatSlotSpans(selectedGroup)
  return {
    ok: true,
    slotData: {
      ...selectedGroup[0],
      endTime: selectedGroup[selectedGroup.length - 1].endTime,
      displayRange,
    },
    firstSlotId: selectedGroup[0].id,
    slotIds: finalSlotIds,
    numberOfSlots: finalSlotIds.length,
  }
}

// Giữ tham chiếu ổn định khi không có state điều hướng, để effect không chạy lại mỗi lần render
const EMPTY_STATE = {}

function SplitPayment() {
  const currentUser = useCurrentUser()
  // Elo & Fair Play thật của người đặt (thẻ thông tin + vé)
  const standing = usePlayerStanding()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state || EMPTY_STATE

  const [slotError, setSlotError] = useState('')
  const [activeSlotData, setActiveSlotData] = useState(null)
  const [resolvedSlotId, setResolvedSlotId] = useState(null)
  const [resolvedSlotIds, setResolvedSlotIds] = useState([])
  const [resolvedNumberOfSlots, setResolvedNumberOfSlots] = useState(() => state.numberOfSlots || 1)

  // Kiểm tra ca người dùng đã chọn còn trống không. Không tự đổi sang ca khác.
  useEffect(() => {
    let isMounted = true
    const isGuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

    // Tìm mã sân con (SubCourt ID) thực tế
    const actualCourtId = findSubCourtId(state)
    const rawSlotId = typeof state.courtSlotId === 'string' && isGuidRegex.test(state.courtSlotId) ? state.courtSlotId : null
    const targetDate = (state.date || new Date().toISOString()).slice(0, 10)

    if (!actualCourtId) {
      return undefined
    }

    getCourtSlots(actualCourtId, targetDate)
      .then((slots) => {
        if (!isMounted || !Array.isArray(slots) || slots.length === 0) return

        // 1. Trường hợp rawSlotId là ID ca thật trong danh sách slots (không phải ID của sân con)
        const isRawSlotACourt = rawSlotId === actualCourtId
        const directSlot = !isRawSlotACourt && rawSlotId ? slots.find((s) => s.id === rawSlotId) : null

        if (directSlot) {
          const resolvedDirect = resolveSelectedSlotWindow(slots, directSlot, actualCourtId, state)
          if (!resolvedDirect.ok) { setSlotError('Ca bạn chọn hiện đã được đặt hoặc đã qua giờ. Vui lòng quay lại chọn ca khác.'); return }
          setActiveSlotData(resolvedDirect.slotData)
          setResolvedSlotId(resolvedDirect.firstSlotId)
          setResolvedSlotIds(resolvedDirect.slotIds)
          setResolvedNumberOfSlots(resolvedDirect.numberOfSlots)
          setSlotError('')
          return
        }

        // 2. Trường hợp rawSlotId chưa có hoặc bị truyền nhầm thành mã sân con (courtId):
        // Hệ thống tự động khớp theo khung giờ người dùng đã chọn (vd: "14:00 - 16:00")
        const timeRangeStr = String(state.slot || '')
        const startHourMatch = timeRangeStr.match(/(\d{1,2}):(\d{2})/)
        const startStr = startHourMatch ? `${startHourMatch[1].padStart(2, '0')}:${startHourMatch[2]}` : null

        let matchedSlot = null
        if (startStr) {
          matchedSlot = slots.find(
            (s) => vnClock(s.startTime) === startStr && s.isBookable !== false && !s.isPast
          )
        }
        // Nếu không khớp chính xác giờ bắt đầu, lấy ca khả dụng đầu tiên còn trống
        if (!matchedSlot) {
          matchedSlot = slots.find((s) => s.isBookable !== false && !s.isPast && String(s.status || 'available').toLowerCase() === 'available')
        }

        if (matchedSlot) {
          const resolvedMatch = resolveSelectedSlotWindow(slots, matchedSlot, actualCourtId, state)
          if (!resolvedMatch.ok) { setSlotError(`Khung giờ ${timeRangeStr || ""} ngày ${targetDate} hiện không đủ ca trống liên tiếp. Vui lòng chọn ca khác.`); return }
          setActiveSlotData(resolvedMatch.slotData)
          setResolvedSlotId(resolvedMatch.firstSlotId)
          setResolvedSlotIds(resolvedMatch.slotIds)
          setResolvedNumberOfSlots(resolvedMatch.numberOfSlots)
          setSlotError('')
          console.log('[SplitPayment] ✅ Đã đồng bộ khung giờ ca sân:', resolvedMatch.slotData.displayRange, 'SlotIds:', resolvedMatch.slotIds)
        } else {
          setSlotError(`Khung giờ ${timeRangeStr || ''} ngày ${targetDate} hiện không còn ca trống. Vui lòng quay lại chọn ca khác.`)
        }
      })
      .catch((err) => {
        console.warn('[SplitPayment] Không thể kiểm tra ca sân từ máy chủ:', err)
      })

    return () => { isMounted = false }
  }, [state])

  // Thông tin cơ sở/ca đặt sân nhận từ state điều hướng hoặc đồng bộ trực tiếp từ API
  const SPORT_LABELS = {
    badminton: 'CẦU LÔNG',
    pickleball: 'PICKLEBALL',
    football: 'BÓNG ĐÁ',
    basketball: 'BÓNG RỔ',
    tennis: 'TENNIS',
    volleyball: 'BÓNG CHUYỀN',
    table_tennis: 'BÓNG BÀN',
  }
  const courtName = state.court || 'Chưa chọn cơ sở'
  const subCourt = state.subCourt || '—'
  const subCourts = state.subCourts || (state.subCourt ? state.subCourt.split(', ') : [])
  const courtCount = state.courtCount || subCourts.length || 1
  const address = state.address || 'Chưa cập nhật địa chỉ'
  const locationName =
    state.locationName ||
    (state.address ? (address.includes(',') ? address.split(',').slice(-2).join(', ').trim() : address) : '—')
  const slotTime = activeSlotData
    ? (activeSlotData.displayRange || `${vnClock(activeSlotData.startTime)} - ${vnClock(activeSlotData.endTime)}`)
    : (state.slot || 'Chưa chọn ca')
  const hours = state.hours || (state.slotCount ? state.slotCount * 1.0 : 1.0)
  const totalAmount = Number(state.total) || Number(activeSlotData?.price) || 0
  // Giảm giá đặt gói: cơ sở bật + đơn từ 4 ca thì FE trừ 10% (BE tính lại khi đặt). orderAmount = số phải trả cả đơn.
  // Gói định kỳ (cùng ca, cùng sân, cùng thứ, ≥ 4 tuần liên tiếp): giảm giá nếu cơ sở bật, không cho chia tiền
  const isPackage = Boolean(state.bulkPackage)
  // Ca đầu tiên của gói (sớm nhất trong các ca đã chọn): dùng cho luật khóa hủy 48h của gói định kỳ
  const packageFirstStart = (Array.isArray(state.selectedSlots) ? state.selectedSlots : [])
    .map((s) => s?.startTime)
    .filter(Boolean)
    .sort((a, b) => new Date(a) - new Date(b))[0] || null
  const recurringCancelLocked = isRecurringCancelLocked(isPackage, packageFirstStart)
  const packageAmount = bulkDiscount(totalAmount, isPackage, state.bulkDiscountPercent).payable

  // Voucher của tôi (GET /api/v1/wallet/vouchers?status=ACTIVE): gửi voucherId khi POST /bookings, BE tính số tiền giảm chính thức.
  // FE hiển thị số giảm dự kiến = discountPercent% số tiền đơn (sau giảm gói).
  const [voucherList, setVoucherList] = useState({ loaded: false, items: [], error: '' })
  const [selectedVoucherId, setSelectedVoucherId] = useState(() => state.voucherId || '')
  useEffect(() => {
    let cancelled = false
    getWalletVouchers({ status: 'ACTIVE' })
      .then((items) => {
        if (cancelled) return
        const now = Date.now()
        const usable = items.filter((v) => v.id && v.status === VOUCHER_STATUS.AVAILABLE && Number(v.discountPercent) > 0 &&
          (!v.expiresAt || Number.isNaN(Date.parse(v.expiresAt)) || Date.parse(v.expiresAt) > now))
        setVoucherList({ loaded: true, items: usable, error: '' })
      })
      .catch((err) => { if (!cancelled) setVoucherList({ loaded: true, items: [], error: err?.message || 'Không tải được voucher.' }) })
    return () => { cancelled = true }
  }, [])
  // Voucher chỉ dùng khi đặt đúng 1 ca lẻ: nhiều ca (kể cả liền nhau), đặt định kỳ / gói thì không dùng được (BE trả 400).
  // Chia tiền cũng không dùng được (xử lý ở chỗ chọn chế độ thanh toán).
  const bookingSlotCount = resolvedSlotIds.length || (Array.isArray(state.courtSlotIds) ? state.courtSlotIds.length : 0) || Number(state.numberOfSlots) || 1
  const voucherBlockedReason = isPackage || state.recurring
    ? 'Voucher không áp dụng cho đặt định kỳ / gói (chỉ dùng khi đặt 1 ca lẻ).'
    : bookingSlotCount > 1
    ? 'Voucher chỉ áp dụng khi đặt 1 ca lẻ.'
    : ''
  // facilityId của voucher: chỉ dùng tại cơ sở đó; null: mọi cơ sở
  const voucherFitsFacility = (v) => !v.facilityId || String(v.facilityId) === String(state.facilityId || '')
  const selectedVoucher = voucherBlockedReason
    ? null
    : voucherList.items.find((v) => v.id === selectedVoucherId && voucherFitsFacility(v)) || null
  const voucherDiscount = selectedVoucher ? Math.round((packageAmount * Number(selectedVoucher.discountPercent)) / 100) : 0
  const orderAmount = Math.max(0, packageAmount - voucherDiscount)
  const recurring = state.recurring || null
  const hourlyRate = state.hourlyRate || (hours > 0 ? Math.round(totalAmount / hours) : 0)
  const unitPrice = state.unitPrice || (courtCount > 0 ? Math.round(totalAmount / courtCount) : 0)
  const courtImage = state.image || '/sports-bg.jpg'
  const sportLabel = SPORT_LABELS[state.sport] || (state.sport ? String(state.sport).toUpperCase() : 'THỂ THAO')
  const floorType = state.subCourtDesc || ''

  const bookingDateStr = (state.date || new Date().toISOString()).slice(0, 10)
  const displayBookingDate = useMemo(() => {
    if (state.dateLabel) return state.dateLabel
    if (!state.date) return 'Hôm nay'
    try {
      const parts = bookingDateStr.split('-').map(Number)
      const d = new Date(parts[0], parts[1] - 1, parts[2])
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      d.setHours(0, 0, 0, 0)
      const diffDays = Math.round((d - today) / (1000 * 60 * 60 * 24))
      const dayNames = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7']
      const dayName = dayNames[d.getDay()]
      const dateFormatted = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
      if (diffDays === 0) return `Hôm nay (${dayName}, ${dateFormatted})`
      if (diffDays === 1) return `Ngày mai (${dayName}, ${dateFormatted})`
      return `${dayName} (${dateFormatted}/${d.getFullYear()})`
    } catch {
      return state.date
    }
  }, [state.date, state.dateLabel, bookingDateStr])

  // Booking step: 'confirm' | 'bank_qr' | 'ticket_pass'
  const [step, setStep] = useState('confirm')

  // Payment configuration
  const [paymentMode, setPaymentMode] = useState('full') // 'full' | 'split'
  const [paymentChannel, setPaymentChannel] = useState('escrow') // 'escrow' | 'bank'
  const [note, setNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [bookingResult, setBookingResult] = useState(null)
  const [qrTicketData, setQrTicketData] = useState(null)
  const [showRawResponse, setShowRawResponse] = useState(false)

  // Quản lý phiên thanh toán PayOS thật (tiền thật)
  const [payosSession, setPayosSession] = useState(null)
  const [payosCheckAttempt, setPayosCheckAttempt] = useState(0)

  // Số dư khả dụng (balance) và tiền đang tạm giữ (frozenBalance) luôn lấy từ GET /api/v1/wallet;
  // localStorage chỉ là bản sao do getWallet ghi để TopBar đồng bộ, không dùng làm số dư ban đầu
  const [walletBalance, setWalletBalance] = useState(0)
  const [frozenBalance, setFrozenBalance] = useState(0)

  // Đồng bộ số dư ví thực tế từ Backend API
  useEffect(() => {
    let isMounted = true
    getWallet()
      .then((w) => {
        if (isMounted && w && typeof w.balance === 'number') {
          setWalletBalance(w.balance)
          setFrozenBalance(Number(w.frozenBalance) || 0)
        }
      })
      .catch(() => {})
    return () => { isMounted = false }
  }, [])

  // Mã QR Check-in Pass cố định sau khi đặt sân thành công
  const [qrToken, setQrToken] = useState('') // lấy từ GET /bookings/{id}/qr-ticket sau khi đặt thành công

  // Notification modal state
  const [modalData, setModalData] = useState(null)
  const [copiedField, setCopiedField] = useState(null)

  // =========================================================================
  // ĐẶT SÂN CHIA TIỀN VỚI BẠN BÈ (Image 1: Bước 1, 2, 3, 4, 5)
  // =========================================================================

  const [lookupPhone, setLookupPhone] = useState('')
  const [lookupLoading, setLookupLoading] = useState(false)
  const [lookupResult, setLookupResult] = useState(null)
  const [lookupError, setLookupError] = useState(null)
  // Bạn chơi chỉ được thêm bằng cách tra cứu số điện thoại thật (GET /api/accounts/lookup), không tạo sẵn người mẫu
  const [invitedFriends, setInvitedFriends] = useState([])

  // Trạng thái đơn: PENDING | PAID | CHECKED_IN | CANCELLED
  const [bookingStatus, setBookingStatus] = useState('PAID')
  const [deadlineSeconds, setDeadlineSeconds] = useState(30 * 60) // 30 phút theo Bước 2
  const [isPayingRemaining, setIsPayingRemaining] = useState(false)

  // Kiểm tra vé QR có đã check-in hoặc quá giờ chưa check-in hay không
  const [ticketNowMs, setTicketNowMs] = useState(() => nowMs())
  useEffect(() => {
    if (step !== 'ticket_pass') return undefined
    const timer = setInterval(() => setTicketNowMs(nowMs()), 15000)
    return () => clearInterval(timer)
  }, [step])
  const slotEndIso =
    activeSlotData?.endTime ||
    bookingResult?.endTime ||
    bookingResult?.data?.endTime ||
    qrTicketData?.endTime ||
    null
  const isTicketCheckedIn =
    bookingStatus === 'CHECKED_IN' ||
    bookingStatus === 'COMPLETED' ||
    Boolean(bookingResult?.isCheckedIn) ||
    Number(bookingResult?.checkedInCount) > 0 ||
    (Array.isArray(bookingResult?.participants) &&
      bookingResult.participants.some((p) => Boolean(p?.isCheckedIn)))
  const isTicketExpiredNoCheckIn =
    !isTicketCheckedIn &&
    bookingStatus !== 'CANCELLED' &&
    (bookingStatus === 'NO_SHOW' ||
      bookingStatus === 'EXPIRED' ||
      (slotEndIso &&
        Number.isFinite(new Date(slotEndIso).getTime()) &&
        ticketNowMs > new Date(slotEndIso).getTime()))
  const isTicketQrDisabled =
    isTicketCheckedIn || isTicketExpiredNoCheckIn || bookingStatus === 'CANCELLED'

  // =========================================================================
  // HỦY ĐƠN VÀ HOÀN TIỀN (Image 2)
  // =========================================================================
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [cancellationReasons, setCancellationReasons] = useState([])
  const [selectedReasonCode, setSelectedReasonCode] = useState(1)
  const [customReasonText, setCustomReasonText] = useState('')
  const [isCanceling, setIsCanceling] = useState(false)
  const [cancelError, setCancelError] = useState(null)

  // Lắng nghe cập nhật số dư ví & số dư đóng băng
  useEffect(() => {
    const handleBalanceUpdate = () => {
      const saved = localStorage.getItem('escrow_balance')
      if (saved !== null) setWalletBalance(Number(saved))
    }
    const handleFrozenUpdate = () => {
      const saved = localStorage.getItem('frozen_balance')
      if (saved !== null) setFrozenBalance(Number(saved))
    }
    window.addEventListener('escrow_balance_updated', handleBalanceUpdate)
    window.addEventListener('frozen_balance_updated', handleFrozenUpdate)
    return () => {
      window.removeEventListener('escrow_balance_updated', handleBalanceUpdate)
      window.removeEventListener('frozen_balance_updated', handleFrozenUpdate)
    }
  }, [])

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  const formatVnd = (num) => new Intl.NumberFormat('vi-VN').format(num) + ' Điểm'

  // Che số điện thoại bảo mật (Bước 1: SĐT trả về đã được che)
  const maskPhone = (phone) => {
    if (!phone) return '09•• ••• •••'
    const s = String(phone).replace(/\s+/g, '')
    if (s.includes('•••') || s.includes('*')) return s
    if (s.length >= 10) {
      return `${s.slice(0, 4)} ••• ${s.slice(-3)}`
    }
    return s
  }

  // Tính số giờ còn lại từ bây giờ tới ca thi đấu (Image 2: mốc 48h xét hoàn Điểm)
  const getHoursUntilMatch = () => {
    try {
      const now = new Date()
      const matchDate = new Date()
      if (activeSlotData?.startTime) {
        const slotDate = new Date(activeSlotData.startTime)
        if (!isNaN(slotDate.getTime())) {
          return (slotDate.getTime() - now.getTime()) / (1000 * 60 * 60)
        }
      }
      if (slotTime) {
        const startTimeStr = slotTime.split('-')[0].trim()
        const [h, m] = startTimeStr.split(':').map(Number)
        if (!isNaN(h)) {
          matchDate.setHours(h, m || 0, 0, 0)
          return (matchDate.getTime() - now.getTime()) / (1000 * 60 * 60)
        }
      }
    } catch { /* bỏ qua: không ảnh hưởng luồng chính */ }
    return 50 // Mặc định > 48h nếu chưa rõ thời điểm cụ thể
  }

  // Split calculation: Tổng tiền / (1 Người tạo + N Bạn bè)
  // Đảm bảo chia hợp lý (ca thể thao tối thiểu 2 người)
  const totalParticipantCount = paymentMode === 'split' ? Math.max(1, invitedFriends.length + 1) : 1
  const displaySplitCount = invitedFriends.length > 0 ? (invitedFriends.length + 1) : 2
  // Chia như BE: tiền mỗi ca chia đều cho (người tạo + bạn), làm tròn xuống; phần lẻ người tạo trả.
  // Không đọc được giá từng ca (hoặc đã có giảm giá gói) thì chia trên tổng đơn.
  const pickedPrices = (Array.isArray(state.selectedSlots) ? state.selectedSlots : []).map((s) => Number(s?.price))
  const slotPrices = pickedPrices.length > 0 && pickedPrices.every((p) => Number.isFinite(p) && p > 0) && pickedPrices.reduce((a, b) => a + b, 0) === orderAmount
    ? pickedPrices
    : [orderAmount]
  const splitAmount = splitShares(slotPrices, totalParticipantCount).share // phần mỗi người bạn
  const hostSplitAmount = splitShares(slotPrices, totalParticipantCount).hostShare // phần người tạo (gồm phần lẻ)
  const displaySplitAmount = splitShares(slotPrices, displaySplitCount).share
  const payableAmount = paymentMode === 'full' ? orderAmount : hostSplitAmount

  // Chọn chế độ thanh toán
  const SPLIT_LOCKED_TEXT = 'Tính năng chia tiền không áp dụng cho Gói đặt lịch định kỳ.'
  const handleSelectPaymentMode = (mode) => {
    if (mode === 'split' && isPackage) {
      toast.info(SPLIT_LOCKED_TEXT)
      return
    }
    // BE không cho dùng voucher với đơn chia tiền (400)
    if (mode === 'split' && selectedVoucherId) {
      setSelectedVoucherId('')
      toast.info('Voucher không áp dụng cho đơn chia tiền, đã bỏ chọn voucher.')
    }
    setPaymentMode(mode)
  }

  // Handle Copy to clipboard
  const handleCopy = (text, fieldName) => {
    navigator.clipboard?.writeText(text)
    setCopiedField(fieldName)
    setTimeout(() => setCopiedField(null), 2000)
  }

  const handleDeadlineExpired = () => {
    // Bước 5: Quá hạn mà chưa đủ -> Hệ thống tự hủy đơn và hoàn tiền cho mọi người đã trả
    // Số dư thật do backend cập nhật: tải lại ví (getWallet tự đồng bộ TopBar và các trang khác).
    getWallet().catch(() => {})
    setBookingStatus('CANCELLED')

    window.dispatchEvent(
      new CustomEvent('player_new_notification', {
        detail: {
          id: uid('expired'),
          type: 'booking',
          icon: 'timer_off',
          color: '#DC2626',
          bg: '#FEE2E2',
          title: 'Đơn cùng thanh toán đã hết hạn (CANCELLED)',
          message: `Đơn đặt sân tại ${courtName} đã tự động hủy do quá thời gian góp Điểm của các thành viên.`,
          details: `Hệ thống đã tự động hoàn 100% Điểm (${formatVnd(payableAmount)}) vào Ví Escrow.`,
          time: 'Vừa xong',
          unread: true,
          link: '/wallet',
          linkText: 'Xem số dư ví',
        },
      })
    )
    toast.error(`⏰ Đã hết hạn góp Điểm!\n\nĐơn đặt sân đã tự động hủy do chưa đủ người góp Điểm. Hệ thống đã hoàn trả ${formatVnd(payableAmount)} vào ví Escrow của bạn.`)
  }

  // BƯỚC 5: Đếm ngược hạn nộp tiền (PaymentDeadline). Quá hạn mà chưa đủ -> Hệ thống tự hủy đơn và hoàn tiền
  const readDeadlineSeconds = useEffectEvent(() => deadlineSeconds)
  const onDeadlineExpired = useEffectEvent(() => handleDeadlineExpired())
  useEffect(() => {
    if (step !== 'ticket_pass' || bookingStatus !== 'PENDING') return undefined
    let remaining = readDeadlineSeconds()
    const timer = setInterval(() => {
      remaining = Math.max(0, remaining - 1)
      setDeadlineSeconds(remaining)
      if (remaining === 0) {
        clearInterval(timer)
        onDeadlineExpired()
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [step, bookingStatus])

  // BƯỚC 1: Tìm kiếm bạn bè theo số điện thoại (GET /api/accounts/lookup?phone=...)
  const handleSearchFriend = async (e) => {
    if (e) e.preventDefault()
    const cleanPhone = lookupPhone.replace(/[\s.-]/g, '')
    if (!cleanPhone) {
      setLookupError('Vui lòng nhập số điện thoại bạn bè cần tìm.')
      return
    }
    // Chỉ kiểm tra hình thức (0/+84 + 9 chữ số); tồn tại hay không do BE trả lời.
    // Không lọc đầu số nhà mạng vì tài khoản có thể đã lưu số như 0123456789.
    if (!/^(0|\+84)[0-9]{9}$/.test(cleanPhone)) {
      setLookupError('Số điện thoại phải gồm 10 chữ số (ví dụ: 0912345678).')
      return
    }
    setLookupLoading(true)
    setLookupError(null)
    setLookupResult(null)
    try {
      const data = await lookupAccountByPhone(cleanPhone)
      if (data) {
        const id = data.id || data.userId
        if (invitedFriends.some((f) => f.id === id)) {
          setLookupError('Người này đã có trong danh sách cùng thanh toán.')
          return
        }
        setLookupResult({
          id,
          fullName: data.fullName || data.name || data.userName || 'Bạn chơi',
          // BE chỉ trả SĐT đã che (phoneMasked); không hiển thị lại số người dùng vừa gõ
          phone: data.phoneMasked || data.phone || '',
          avatarUrl: data.avatarUrl || null,
        })
      } else {
        setLookupError('Không tìm thấy tài khoản với số điện thoại này trên hệ thống.')
      }
    } catch (err) {
      console.warn('[SplitPayment] lookupAccountByPhone notice:', err)
      setLookupError(err?.message || 'Không tìm thấy tài khoản với số điện thoại này trên hệ thống.')
    } finally {
      setLookupLoading(false)
    }
  }

  const handleAddInvitedFriend = async (friend) => {
    if (!friend || !friend.id) return
    if (invitedFriends.some((f) => f.id === friend.id)) {
      toast.warning('Bạn này đã có trong danh sách cùng thanh toán rồi!')
      return
    }
    if (invitedFriends.length >= 7) {
      toast.warning('Tối đa 8 người cùng thanh toán cho 1 đơn đặt sân.')
      return
    }

    const targetBookingId = bookingResult?.id || bookingResult?.bookingId || location.state?.bookingId
    if (targetBookingId) {
      try {
        await addBookingParticipants(targetBookingId, [friend.id])
      } catch (err) {
        toast.error(err?.message || 'Không thêm được người cùng thanh toán.')
        return
      }
    }

    setInvitedFriends((prev) => [
      ...prev,
      {
        id: friend.id,
        fullName: friend.fullName || friend.name || 'Bạn chơi',
        phone: friend.phone || '09•• ••• •••',
        email: friend.email || '',
        status: 'WAITING',
      },
    ])
    setLookupResult(null)
    setLookupPhone('')
  }


  const handleRemoveInvitedFriend = (id) => {
    setInvitedFriends((prev) => prev.filter((f) => f.id !== id))
  }

  // Bạn được mời tự góp tiền từ tài khoản của họ (POST /bookings/{id}/join).
  // Ở đây người tạo chỉ đồng bộ lại trạng thái góp tiền thật: GET /bookings/{id} -> participants[].paymentStatus
  const [syncingParticipants, setSyncingParticipants] = useState(false)
  const handleRefreshParticipants = async () => {
    const bookingId =
      (typeof bookingResult === 'string' && isValidGuid(bookingResult) ? bookingResult : null) ||
      bookingResult?.id ||
      bookingResult?.bookingId ||
      bookingResult?.data?.id ||
      location.state?.bookingId
    if (!isValidGuid(bookingId)) {
      toast.error('Chưa có mã đơn đặt sân để cập nhật.')
      return
    }
    setSyncingParticipants(true)
    try {
      const detail = await getBookingById(bookingId)
      const paidIds = new Set((detail?.participants || []).filter((p) => /PAID|HELD|CHECKED_IN/i.test(p.paymentStatus || '')).map((p) => String(p.userId)))
      setInvitedFriends((prev) => prev.map((f) => (paidIds.has(String(f.id)) ? { ...f, status: 'PAID' } : f)))
      const status = String(detail?.bookingStatus || '').toUpperCase()
      if (status) setBookingStatus(status)
      toast.success(status === 'PAID' ? 'Mọi người đã góp đủ, đơn đã xác nhận.' : 'Đã cập nhật trạng thái góp Điểm.')
    } catch (err) {
      toast.error(err?.message || 'Không tải được trạng thái đơn.')
    } finally {
      setSyncingParticipants(false)
    }
  }

  // BƯỚC 4: (Tùy chọn) Người tạo trả nốt phần của người chưa góp -> POST /api/v1/bookings/{bookingId}/pay-remaining
  const handlePayRemaining = async () => {
    const unpaid = invitedFriends.filter((f) => f.status !== 'PAID')
    if (unpaid.length === 0) {
      toast.warning('Tất cả mọi người đã góp đủ Điểm rồi!')
      return
    }
    const remainingDue = unpaid.length * splitAmount
    if (walletBalance < remainingDue) {
      toast.error(`Số dư ví (${formatVnd(walletBalance)}) không đủ để trả nốt (${formatVnd(remainingDue)})! Vui lòng nạp thêm tiền.`)
      return
    }

    const confirmPay = (await confirmDialog(
      `👉 Người tạo trả nốt phần của ${unpaid.length} người chưa góp (${formatVnd(remainingDue)}) để xác nhận đơn ngay?\n\nLưu ý: Những người chưa góp sẽ bị loại khỏi đơn theo quy định Bước 4.`
    ))
    if (!confirmPay) return

    setIsPayingRemaining(true)
    try {
      const bookingId =
        (typeof bookingResult === 'string' && isValidGuid(bookingResult) ? bookingResult : null) ||
        bookingResult?.id ||
        bookingResult?.bookingId ||
        bookingResult?.data?.id
      if (!isValidGuid(bookingId)) {
        toast.error('Chưa có mã đơn đặt sân để thanh toán.')
        return
      }
      let payResult = null
      try {
        payResult = await payRemainingBooking(bookingId)
      } catch (apiErr) {
        if (await handleInsufficientBalance(apiErr, { action: 'PAY_REMAINING', bookingId, donePath: '/dashboard' })) return
        toast.error(apiErr?.message || 'Không thanh toán được phần còn lại.')
        return
      }

      // Số dư thật do backend cập nhật: tải lại ví (getWallet tự đồng bộ TopBar và các trang khác).
      getWallet().catch(() => {})

      // Loại bỏ người chưa góp khỏi đơn và chuyển trạng thái đơn sang PAID
      setInvitedFriends((prev) => prev.filter((f) => f.status === 'PAID'))
      setBookingStatus('PAID')

      window.dispatchEvent(
        new CustomEvent('player_new_notification', {
          detail: {
            id: uid('pay_remaining'),
            type: 'booking',
            icon: 'check_circle',
            color: '#15803D',
            bg: '#DCFCE7',
            title: 'Đã thanh toán nốt phần còn lại (PAID)!',
            message: `Người tạo đã đóng nốt ${formatVnd(remainingDue)}. Đơn đã xác nhận thành công và chuyển sang PAID.`,
            time: 'Vừa xong',
            unread: true,
            link: '/checkin',
            linkText: 'Xem vé QR',
          },
        })
      )
      toast.success(payResult?.message || `Đã thanh toán nốt ${formatVnd(remainingDue)}, đơn đặt sân đã được xác nhận.`)
    } finally {
      setIsPayingRemaining(false)
    }
  }

  // HỦY ĐƠN VÀ HOÀN TIỀN (Image 2)
  const handleOpenCancelModal = async () => {
    if (bookingStatus === 'CHECKED_IN') {
      toast.error('Đơn đã check-in tại sân không thể hủy theo quy định!')
      return
    }
    setShowCancelModal(true)
    setCancelError(null)
    try {
      const reasons = await getCancellationReasons()
      if (Array.isArray(reasons) && reasons.length > 0) {
        setCancellationReasons(reasons)
        setSelectedReasonCode(reasons[0].code)
      }
    } catch (e) {
      console.warn('[SplitPayment] Không thể tải cancellation reasons:', e)
    }
  }

  const handleConfirmCancel = async () => {
    const bookingId =
      (typeof bookingResult === 'string' && isValidGuid(bookingResult) ? bookingResult : null) ||
      bookingResult?.id ||
      bookingResult?.bookingId ||
      bookingResult?.data?.id

    const selectedReasonObj = cancellationReasons.find((r) => r.code === selectedReasonCode)
    const finalReason = selectedReasonObj?.isCustom
      ? customReasonText.trim() || 'Lý do khác'
      : selectedReasonObj?.label || 'Người đặt yêu cầu hủy đơn'

    setIsCanceling(true)
    setCancelError(null)
    try {
      // Đơn đang dùng cho kèo LFG không hủy trực tiếp được: phải hủy kèo (POST /api/v1/lfgs/{cardId}/cancel)
      // Số tiền hoàn lấy từ kết quả BE (BE áp dụng quy định 48h), không tự đoán ở FE
      const isLfg = Boolean(state.isLfg || state.cardId)
      let refundAmount = 0
      let lfgSummary = '' // hủy kèo: số tiền hoàn / mã giảm giá / điểm Fair Play do BE tính
      if (isLfg && state.cardId) {
        const result = await cancelLfg(state.cardId, { reason: finalReason })
        refundAmount = Number(result?.hostRefund) || 0
        lfgSummary = describeLfgCancelResult(result)
      } else if (isValidGuid(bookingId)) {
        const result = await cancelBooking(bookingId, {
          reasonCode: selectedReasonCode,
          reason: finalReason,
        })
        refundAmount = Number(result?.refundAmount) || 0
      } else {
        throw new Error('Không tìm thấy đơn đặt sân để hủy.')
      }
      const isEligibleRefund = refundAmount > 0

      // Xử lý hoàn tiền
      if (isEligibleRefund) {
        getWallet().catch(() => {})
        window.dispatchEvent(new Event('escrow_balance_updated'))
      }

      setBookingStatus('CANCELLED')
      setShowCancelModal(false)

      window.dispatchEvent(
        new CustomEvent('player_new_notification', {
          detail: {
            id: uid('cancel'),
            type: 'booking',
            icon: 'cancel',
            color: '#DC2626',
            bg: '#FEE2E2',
            title: lfgSummary ? 'Đã hủy kèo và đơn đặt sân (CANCELLED)' : `Đã hủy đơn đặt sân (CANCELLED) • ${isEligibleRefund ? 'Hoàn 100%' : 'Không hoàn Điểm'}`,
            message: `Đơn tại ${courtName} đã được hủy thành công. Lý do: ${finalReason}.`,
            details: lfgSummary || (isEligibleRefund
              ? `Hủy trước ca >= 48h: Đã hoàn ${formatVnd(refundAmount)} vào Ví Escrow.`
              : 'Hủy dưới 48h trước giờ chơi: Không được hoàn Điểm theo quy định.'),
            time: 'Vừa xong',
            unread: true,
            link: '/wallet',
            linkText: 'Xem ví Escrow',
          },
        })
      )

      toast.success(
        `Đã hủy đơn đặt sân thành công!\n\n${
          lfgSummary ? lfgSummary
          : isEligibleRefund
            ? `💰 Bạn đã được hoàn ${formatVnd(refundAmount)} vào Ví Escrow vì hủy trước giờ chơi từ 48 giờ trở lên.`
            : `⚠️ Hủy dưới 48 giờ trước giờ chơi: Theo quy định, không được hoàn Điểm.`
        }`
      )
    } catch (err) {
      console.error('[SplitPayment] Hủy đơn thất bại:', err)
      setCancelError(err?.message || 'Lỗi khi gửi yêu cầu hủy đơn.')
    } finally {
      setIsCanceling(false)
    }
  }

  // Regex kiểm tra chuỗi có phải UUID/GUID hợp lệ (8-4-4-4-12 hex) và không thuộc ca đã qua giờ bắt đầu
  const isValidGuid = (id) =>
    typeof id === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id.trim())

  // Xác định ID ca sân người dùng đã chọn (GUID từ API). Trả null nếu không có, không dùng ca mặc định.
  const resolveCurrentSlotId = () => {
    // 1. Ưu tiên cao nhất là ca thực tế đã được verify/đồng bộ khả dụng từ máy chủ
    if (resolvedSlotId && isValidGuid(resolvedSlotId)) return resolvedSlotId
    if (activeSlotData && isValidGuid(activeSlotData.id)) return activeSlotData.id

    const actualCourtId = findSubCourtId(state)
    // 2. Không được trả về state.courtSlotId nếu nó trùng với actualCourtId hoặc state.courtId (vì đó là ID sân con, không phải ID ca sân)
    if (isValidGuid(state.courtSlotId) && state.courtSlotId !== actualCourtId && state.courtSlotId !== state.courtId) {
      return state.courtSlotId
    }
    if (Array.isArray(state.courtSlotIds)) {
      const found = state.courtSlotIds.find((id) => isValidGuid(id) && id !== actualCourtId && id !== state.courtId)
      if (found) return found
    }
    if (Array.isArray(state.selectedSlots)) {
      const found = state.selectedSlots.find((s) => isValidGuid(s?.id) && s.id !== actualCourtId)
      if (found) return found.id
    }
    try {
      const cachedId = localStorage.getItem('sportnexus_selected_slot_id')
      if (isValidGuid(cachedId) && cachedId !== actualCourtId) return cachedId
      const cachedList = JSON.parse(localStorage.getItem('sportnexus_selected_slot_ids') || '[]')
      if (Array.isArray(cachedList)) {
        const found = cachedList.find((id) => isValidGuid(id) && id !== actualCourtId)
        if (found) return found
      }
    } catch {
      // Bỏ qua lỗi parse
    }
    return null
  }

  const resolveCurrentSlotIds = () => {
    if (Array.isArray(resolvedSlotIds) && resolvedSlotIds.length > 0) {
      return resolvedSlotIds
    }
    const actualCourtId = findSubCourtId(state)
    if (Array.isArray(state.courtSlotIds)) {
      const valid = state.courtSlotIds.filter((id) => isValidGuid(id) && id !== actualCourtId && id !== state.courtId)
      if (valid.length > 0) return valid
    }
    if (Array.isArray(state.selectedSlots)) {
      const valid = state.selectedSlots.map((s) => s?.id).filter((id) => isValidGuid(id) && id !== actualCourtId)
      if (valid.length > 0) return valid
    }
    if (resolvedSlotId && isValidGuid(resolvedSlotId)) return [resolvedSlotId]
    if (activeSlotData && isValidGuid(activeSlotData.id)) return [activeSlotData.id]
    if (isValidGuid(state.courtSlotId) && state.courtSlotId !== actualCourtId && state.courtSlotId !== state.courtId) {
      return [state.courtSlotId]
    }
    const single = resolveCurrentSlotId()
    return single ? [single] : []
  }

  // Hàm tạo payload đặt sân chuẩn theo đặc tả Bước 2 API
  const buildBookingPayload = () => {
    const validSingleId = resolveCurrentSlotId()
    const validSlotIds = resolveCurrentSlotIds()

    if (!validSingleId && validSlotIds.length === 0) {
      return null
    }

    const finalNumberOfSlots = Number(resolvedNumberOfSlots || state.numberOfSlots || (validSlotIds.length > 0 ? validSlotIds.length : 1)) || 1
    // Cách 1 (N ca liên tiếp từ ca đầu) chỉ khi chắc chắn liên tiếp; nếu không rõ thì kiểm tra giờ các ca đã chọn.
    const slotsAreContiguous = () => {
      const picked = (Array.isArray(state.selectedSlots) ? state.selectedSlots : [])
        .filter((s) => validSlotIds.includes(s?.id) && s.startTime && s.endTime)
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
      if (picked.length !== validSlotIds.length) return false
      return picked.every((s, i) => i === 0 || new Date(picked[i - 1].endTime).getTime() === new Date(s.startTime).getTime())
    }
    const isConsecutive = state.isConsecutive !== false &&
      (validSlotIds.length <= 1 || state.isConsecutive === true || slotsAreContiguous())

    // Lấy danh sách ID người tham gia nếu chia tiền (Bước 2: participantIds: [...])
    const activeParticipantIds = paymentMode === 'split' && Array.isArray(invitedFriends)
      ? invitedFriends.map((f) => f.id).filter(isValidGuid)
      : []

    if (isConsecutive && validSingleId) {
      // Cách 1: courtSlotId + numberOfSlots (đặt N ca liên tiếp, tối đa 24). courtSlotIds để null
      return {
        courtSlotId: validSingleId,
        // Có đủ danh sách ca thì số ca = đúng số ca đã chọn, tránh đặt dư khi state.numberOfSlots lệch
        numberOfSlots: validSlotIds.length > 1 ? validSlotIds.length : finalNumberOfSlots,
        courtSlotIds: null,
        totalAmount: 0, // Server tự tính giá
        isSplitPayment: paymentMode === 'split',
        participantIds: activeParticipantIds,
        voucherId: paymentMode === 'split' ? null : selectedVoucher?.id || null,
        isRecurring: isPackage,
      }
    }

    // Cách 2: courtSlotIds = đủ mọi ca (1 tiếng) đã chọn, courtSlotId để null.
    // numberOfSlots phải là 1: BE coi mỗi id là ca bắt đầu và đặt numberOfSlots ca liên tiếp từ đó,
    // gửi N (số ca) sẽ đặt dư ca và trừ dư tiền. Không gửi null vì BE là int không null.
    return {
      courtSlotId: null,
      numberOfSlots: 1,
      courtSlotIds: validSlotIds.length > 0 ? validSlotIds : [validSingleId],
      totalAmount: 0,
      isSplitPayment: paymentMode === 'split',
      participantIds: activeParticipantIds,
      voucherId: paymentMode === 'split' ? null : selectedVoucher?.id || null,
      isRecurring: isPackage,
    }
  }

  // ===== Giữ chỗ tạm (POST /api/v1/bookings/hold, ~5 phút) =====
  // Giữ sau khi đã kiểm tra ca còn trống; 409 → quay lại chọn ca. Rời trang (quay lại, đóng tab, đổi route) → DELETE /hold.
  // hold = { until: mốc hết hạn (ms) } khi đang giữ; 'pending' khi đang gửi yêu cầu.
  const [hold, setHold] = useState(null)
  // Giữ chỗ bị từ chối vì thiếu số dư: { detail, message } để mở popup nạp tiền (xem offerTopUp)
  const [holdTopUp, setHoldTopUp] = useState(null)
  const [holdClock, setHoldClock] = useState(() => nowMs())
  const holdKeyRef = useRef('') // body đã giữ, tránh gửi lặp
  const holdActiveRef = useRef(false) // đang giữ và chưa tạo đơn → cần nhả khi rời trang
  const slotsResolved = resolvedSlotIds.length > 0 || !findSubCourtId(state)

  const leaveToSlotPicker = useEffectEvent(() => {
    if (location.key !== 'default') navigate(-1)
    else navigate('/court-finder')
  })

  const requestHold = useEffectEvent(async () => {
    const payload = buildBookingPayload()
    if (!payload) return
    // Gửi kèm voucher / người chia tiền / gói để BE tính đúng số tiền người giữ phải trả (kiểm tra số dư)
    const body = {
      courtSlotId: payload.courtSlotId,
      numberOfSlots: payload.numberOfSlots,
      courtSlotIds: payload.courtSlotIds,
      participantIds: payload.participantIds,
      voucherId: payload.voucherId,
      isRecurring: payload.isRecurring,
    }
    const key = JSON.stringify(body)
    if (holdKeyRef.current === key) return
    holdKeyRef.current = key
    // Đang giữ mà gọi lại (đổi voucher / chia tiền) = gia hạn với số tiền mới
    const renewing = holdActiveRef.current
    setHold('pending')
    try {
      const data = await holdBookingSlots(body)
      const until = parseVnTime(data?.heldUntil)
      holdActiveRef.current = true
      setHoldClock(nowMs())
      setHold({ until: Number.isFinite(until) ? until : nowMs() + (Number(data?.holdSeconds) || 300) * 1000 })
    } catch (err) {
      // Lỗi (kể cả khi gia hạn): dừng đếm ngược, không coi là đang giữ chỗ nữa
      setHold(null)
      if (renewing) {
        holdActiveRef.current = false
        releaseBookingHold()
      }
      if (err?.status === 409) {
        toast.error('Ca đã có người giữ hoặc đặt. Vui lòng chọn ca khác.')
        leaveToSlotPicker()
        return
      }
      // Số dư không đủ trả phần của người giữ: popup nạp tiền như khi đặt sân
      if (isInsufficientBalance(err)) {
        setHoldTopUp({ detail: err.errorDetail, message: err.message })
        return
      }
      const message = err?.message || 'Không giữ được chỗ tạm cho ca này.'
      if (renewing) {
        toast.error(message, { action: { label: 'Chọn lại ca', onClick: () => leaveToSlotPicker() } })
        return
      }
      toast.warning(message)
    }
  })

  const holdExtrasKey = JSON.stringify([paymentMode, selectedVoucher?.id || null, invitedFriends.map((f) => f.id)])
  useEffect(() => {
    if (step === 'confirm' && slotsResolved && !slotError) Promise.resolve().then(() => requestHold())
  }, [step, slotsResolved, slotError, holdExtrasKey])

  const handleHoldExpired = useEffectEvent(() => {
    if (!holdActiveRef.current) return
    holdActiveRef.current = false
    holdKeyRef.current = ''
    setHold(null)
    if (isSubmitting) return
    if (step === 'confirm') {
      toast.error('Hết thời gian giữ chỗ. Vui lòng chọn lại ca.')
      leaveToSlotPicker()
    } else {
      toast.warning('Hết thời gian giữ chỗ: ca có thể bị người khác đặt trước khi bạn thanh toán xong.')
    }
  })

  useEffect(() => {
    if (!hold || hold === 'pending') return undefined
    const timer = setInterval(() => {
      const t = nowMs()
      setHoldClock(t)
      if (t >= hold.until) {
        clearInterval(timer)
        handleHoldExpired()
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [hold])

  // Đã tạo đơn: chỗ giữ được BE chuyển thành đơn, không nhả nữa
  useEffect(() => {
    if (bookingResult) holdActiveRef.current = false
  }, [bookingResult])

  // Nhả chỗ khi rời trang: đóng tab / tải lại (pagehide) hoặc chuyển route (unmount)
  useEffect(() => {
    const onPageHide = () => {
      if (holdActiveRef.current) releaseBookingHold({ keepalive: true })
    }
    window.addEventListener('pagehide', onPageHide)
    return () => {
      window.removeEventListener('pagehide', onPageHide)
      if (holdActiveRef.current) releaseBookingHold({ keepalive: true })
      holdActiveRef.current = false
      holdKeyRef.current = ''
    }
  }, [])

  const holdSecondsLeft = hold && hold !== 'pending' ? Math.max(0, Math.ceil((hold.until - holdClock) / 1000)) : 0

  // Trích xuất chuỗi mã vé QR an toàn từ phản hồi GET /api/v1/bookings/{id}/qr-ticket
  const extractQrToken = (ticketRes) => {
    if (!ticketRes) return ''
    if (typeof ticketRes === 'string') return ticketRes.trim()
    const candidates = [
      ticketRes.qrCode,
      ticketRes.qrToken,
      ticketRes.ticketCode,
      ticketRes.code,
      ticketRes.token,
      typeof ticketRes.qrTicket === 'string' ? ticketRes.qrTicket : (ticketRes.qrTicket?.qrCode || ticketRes.qrTicket?.token),
      ticketRes.data?.qrCode,
      ticketRes.data?.qrToken,
      ticketRes.data?.ticketCode,
      ticketRes.data?.code,
      ticketRes.data?.token,
    ]
    const found = candidates.find((c) => typeof c === 'string' && c.trim().length > 0)
    return found ? found.trim() : ''
  }

  // Action: Click "Xác nhận thanh toán & lấy vé QR" (Thực hiện Bước 3, 4, 5)
  const handleConfirmCheckout = async () => {
    if (paymentMode === 'split' && invitedFriends.length === 0) {
      toast.warning('Vui lòng tra cứu số điện thoại để thêm ít nhất 1 bạn chơi cùng thanh toán, hoặc chọn Thanh Toán Toàn Bộ.')
      return
    }
    // Đã có suất / kèo trùng khung giờ: hỏi trước khi đặt (cả trả bằng ví lẫn chuyển khoản)
    const conflictBody = buildBookingPayload()
    if (conflictBody && (conflictBody.courtSlotId || conflictBody.courtSlotIds?.length)) {
      setIsSubmitting(true)
      try {
        if (!(await confirmNoScheduleConflict(conflictBody))) return
      } catch (err) {
        toast.error(`Đặt sân không thành công:\n${err?.message || 'Không kiểm tra được lịch trùng.'}`)
        return
      } finally {
        setIsSubmitting(false)
      }
    }
    if (paymentChannel === 'escrow') {
      // Ví không đủ: popup nạp phần thiếu / thanh toán toàn bộ bằng chuyển khoản
      if (walletBalance < payableAmount) {
        await offerTopUp({ required: payableAmount, balance: walletBalance })
        return
      }

      if (slotError) {
        toast.error(`${slotError}`)
        return
      }
      const actualCourtId = findSubCourtId(state)
      const bookingPayload = buildBookingPayload()
      if (!bookingPayload || (!bookingPayload.courtSlotId && (!bookingPayload.courtSlotIds || bookingPayload.courtSlotIds.length === 0))) {
        toast.error('Chưa tìm thấy mã ca sân (GUID) hợp lệ từ hệ thống! Vui lòng quay lại màn hình chọn ca sân để chọn khung giờ còn trống.')
        return
      }
      if (bookingPayload.courtSlotId === actualCourtId || bookingPayload.courtSlotId === state.courtId) {
        toast.error('Hệ thống đang tải lại mã ca sân thực tế từ máy chủ. Vui lòng thử lại sau 2 giây.')
        return
      }

      setIsSubmitting(true)
      try {
        // BƯỚC 3: POST /api/v1/bookings
        let createdBooking = null
        try {
          createdBooking = await createBooking(bookingPayload)
        } catch (apiErr) {
          console.error('[SplitPayment] createBooking API thất bại:', apiErr)
          const errorMsg = apiErr?.message || 'Lỗi xử lý đơn đặt sân từ máy chủ.'
          if (isInsufficientBalance(apiErr)) {
            await offerTopUp(apiErr.errorDetail, errorMsg)
            return
          }
          toast.error(`Đặt sân không thành công:\n${errorMsg}`)
          return
        }

        // BƯỚC 4: Nhận 201 Created. Số dư thật do backend trừ, tải lại ví thay vì tự tính.
        getWallet()
          .then((w) => { if (w && typeof w.balance === 'number') setWalletBalance(w.balance) })
          .catch(() => {})
        window.dispatchEvent(new Event('escrow_balance_updated'))
        setBookingResult(createdBooking)
        console.log('[SplitPayment] ✅ Đặt sân thành công! Dữ liệu phản hồi từ máy chủ (Response):', createdBooking)

        const bookingId =
          (typeof createdBooking === 'string' && isValidGuid(createdBooking) ? createdBooking : null) ||
          createdBooking?.id ||
          createdBooking?.bookingId ||
          createdBooking?.[0]?.bookingId ||
          createdBooking?.[0]?.id ||
          createdBooking?.bookings?.[0]?.bookingId ||
          createdBooking?.bookings?.[0]?.id ||
          createdBooking?.data?.id ||
          createdBooking?.data?.bookingId ||
          (typeof createdBooking?.data === 'string' && isValidGuid(createdBooking.data) ? createdBooking.data : null)
        if (bookingId) {
          try { localStorage.setItem('sportnexus_last_booking_id', bookingId) } catch { /* bỏ qua */ }
          saveBookingSessionWindow(createdBooking, {
            bookingId,
            slotLabel: slotTime,
            date: state.date,
            hours,
            numberOfSlots: bookingPayload.courtSlotIds?.length || bookingPayload.numberOfSlots || hours,
            totalAmount: Number(activeSlotData?.price) || totalAmount,
            courtId: findSubCourtId(state),
            courtName: subCourt,
            facilityId: state.facilityId,
            facilityName: courtName,
            selectedSlots: state.selectedSlots,
          })
        }

        let ticketTokenValue = '' // chỉ dùng mã thật từ qr-ticket; lỗi thì để trống

        // BƯỚC 5: GET /api/v1/bookings/{bookingId}/qr-ticket
        if (isValidGuid(bookingId)) {
          try {
            console.log(`[SplitPayment] 📡 Đang gọi GET /api/v1/bookings/${bookingId}/qr-ticket...`)
            const ticketRes = await getBookingQrTicket(bookingId)
            console.log('[SplitPayment] ✅ Phản hồi vé QR từ máy chủ:', ticketRes)
            if (ticketRes) {
              setQrTicketData(ticketRes)
              ticketTokenValue = extractQrToken(ticketRes)
            }
          } catch (qrErr) {
            console.warn('[SplitPayment] getBookingQrTicket error:', qrErr)
          }
        }
        setQrToken(ticketTokenValue)

        // Đơn chia tiền hay đơn thường do BE quyết định (data.isSplitPayment). Hạn góp theo paymentDeadline của BE:
        // 30 phút từ lúc tạo, hoặc giờ bắt đầu ca nếu sớm hơn.
        const isSplitBooking = paymentMode === 'split' && createdBooking?.isSplitPayment === true
        const deadlineAt = parseVnTime(createdBooking?.paymentDeadline)
        const deadlineText = Number.isFinite(deadlineAt)
          ? new Date(deadlineAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })
          : ''
        if (isSplitBooking) {
          setBookingStatus('PENDING')
          setDeadlineSeconds(secondsUntil(createdBooking?.paymentDeadline) ?? 30 * 60)
        } else {
          setBookingStatus('PAID')
          if (paymentMode === 'split') {
            // Màn vé hiển thị như đơn trả toàn bộ cho khớp số tiền BE đã trừ
            setPaymentMode('full')
            setInvitedFriends([])
            toast.warning('Hệ thống đã tạo đơn thường (không chia tiền) và trừ đủ tiền sân của bạn. Muốn chia tiền, hãy tạo đơn mới và chọn bạn ngay lúc đặt.', { duration: 8000 })
          }
        }

        // Phát thông báo Đặt sân thành công (PAID hoặc PENDING)
        window.dispatchEvent(
          new CustomEvent('player_new_notification', {
            detail: {
              id: uid('book'),
              type: 'booking',
              icon: 'sports_tennis',
              color: isSplitBooking ? '#D97706' : '#15803D',
              bg: isSplitBooking ? '#FEF3C7' : '#EAF7EE',
              title: isSplitBooking
                ? 'Đã tạo đơn cùng thanh toán (Trạng thái: PENDING)!'
                : 'Đặt sân thành công',
              message: `Bạn đã giữ chỗ tại ${courtName} (${subCourt}).`,
              details: isSplitBooking
                ? `Hạn góp: ${deadlineText || '30 phút'} • Người tạo đã đóng ${formatVnd(payableAmount)} • Đang chờ bạn bè góp`
                : `Khung giờ: ${slotTime} • Mã vé: #${ticketTokenValue}`,
              time: 'Vừa xong',
              unread: true,
              link: '/checkin',
              linkText: 'Xem vé QR Pass',
              meta: { court: courtName, timeSlot: slotTime, token: ticketTokenValue },
            },
          })
        )

        setModalData({
          title: isSplitBooking
            ? 'Đã Tạo Đơn Cùng Thanh Toán Thành Công (PENDING)!'
            : 'Thanh Toán & Đặt Sân Thành Công (PAID)!',
          desc: isSplitBooking
            ? createdBooking?.message || `Đã trừ ${formatVnd(payableAmount)} (phần của bạn) từ Ví Escrow. Đơn được xác nhận khi mọi người góp đủ${deadlineText ? ` trước ${deadlineText}` : ''}.`
            : `Đã tự động trừ ${formatVnd(Number(createdBooking?.totalAmountPaid) || orderAmount)} từ Ví Escrow và chuyển vào số dư đóng băng (frozenBalance) bảo chứng 100% tới khi chơi xong. Đang xuất vé QR check-in...`,
          onClose: () => {
            setModalData(null)
            setStep('ticket_pass')
          },
        })

        setTimeout(() => {
          setModalData(null)
          setStep('ticket_pass')
        }, 1500)
      } finally {
        setIsSubmitting(false)
      }
    } else {
      // CASE 2: Thanh toán trực tiếp qua cổng PayOS (tiền thật)
      await handleInitiatePayOS()
    }
  }

  // Ví không đủ Điểm: hỏi nạp phần thiếu hay thanh toán toàn bộ, rồi mở phiên PayOS của trang (nạp xong tự đặt sân)
  const offerTopUp = async (detail, message) => {
    const choice = await askTopUp(detail, message)
    if (!choice) return
    const info = topUpInfoOf(detail)
    await handleInitiatePayOS(choice === 'full' ? info.topUpFull : info.topUpShortfall)
  }
  // Thiếu số dư ở bước giữ chỗ: popup nạp tiền như khi đặt sân (nạp xong trang tự đặt sân)
  const runHoldTopUp = useEffectEvent((request) => offerTopUp(request.detail, request.message))
  useEffect(() => {
    if (!holdTopUp) return
    Promise.resolve().then(() => {
      setHoldTopUp(null)
      runHoldTopUp(holdTopUp)
    })
  }, [holdTopUp])

  // Khởi tạo phiên thanh toán thật qua cổng PayOS (POST /api/v1/wallet/deposit)
  // amountOverride: số tiền nạp từ popup thiếu Điểm (phần thiếu / toàn bộ); mặc định = số tiền phải trả
  const handleInitiatePayOS = async (amountOverride) => {
    const bookingPayload = buildBookingPayload()
    if (!bookingPayload) {
      toast.error('Không tìm thấy mã ca sân (GUID) hợp lệ từ hệ thống! Vui lòng quay lại màn hình chọn ca sân để chọn khung giờ còn trống.')
      return
    }
    const targetAmount = Number(amountOverride) > 0 ? Number(amountOverride) : payableAmount

    if (targetAmount > DEPOSIT_MAX) {
      toast.error(`Số tiền thanh toán (${new Intl.NumberFormat('vi-VN').format(targetAmount)} đ) vượt quá hạn mức nạp tối đa của một giao dịch PayOS (${new Intl.NumberFormat('vi-VN').format(DEPOSIT_MAX)} đ).\nVui lòng vào mục Ví Escrow để nạp tiền thành nhiều lần trước khi đặt sân.`)
      navigate('/wallet', {
        state: {
          returnTo: { path: '/split-payment', state: location.state, label: 'Quay lại đặt sân' },
          suggestedAmount: DEPOSIT_MAX,
        },
      })
      return
    }

    setIsSubmitting(true)
    try {
      // Giới hạn nạp tối thiểu 10.000đ, tối đa 50.000.000đ
      const depositAmount = Math.min(DEPOSIT_MAX, Math.max(DEPOSIT_MIN, Math.round(targetAmount)))
      const depRes = await createDeposit({ amount: depositAmount })
      const orderCode = depRes?.orderCode
      if (!orderCode) throw new Error('Máy chủ không trả về mã đơn (orderCode).')

      // Lưu ngữ cảnh nạp tiền để khi chuyển hướng PayOS có thể quay lại
      savePendingDeposit({
        orderCode,
        amount: depositAmount,
        returnTo: {
          path: '/split-payment',
          state: { ...location.state, voucherId: selectedVoucher?.id || null },
          label: 'Quay lại đặt sân',
        },
      })

      setPayosSession({
        orderCode: String(orderCode),
        checkoutUrl: depRes?.checkoutUrl || '',
        qrCode: depRes?.qrCode || '',
        amount: depRes?.amount ?? depositAmount,
        accountName: depRes?.accountName || 'PAYOS CỔNG THANH TOÁN',
        accountNumber: depRes?.accountNumber || '',
        description: depRes?.description || `SPORTNEXUS ${orderCode}`,
        expiresAt: depRes?.expiredAt ? (typeof depRes.expiredAt === 'number' ? (depRes.expiredAt < 1e12 ? depRes.expiredAt * 1000 : depRes.expiredAt) : Date.parse(depRes.expiredAt)) : nowMs() + 15 * 60 * 1000,
      })
      setStep('bank_qr')
    } catch (err) {
      console.error('[SplitPayment] Khởi tạo thanh toán PayOS thất bại:', err)
      toast.error(`Không thể tạo thanh toán PayOS:\n${err?.message || 'Lỗi kết nối máy chủ'}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Hủy phiên thanh toán PayOS
  const handleCancelPayOS = async () => {
    if (!payosSession?.orderCode) {
      setStep('confirm')
      return
    }
    const confirmCancel = (await confirmDialog('Bạn có chắc muốn hủy đơn thanh toán PayOS này không?'))
    if (!confirmCancel) return

    try {
      await cancelDeposit(payosSession.orderCode)
    } catch { /* bỏ qua: không ảnh hưởng luồng chính */ }
    clearPendingDeposit()
    setPayosSession(null)
    setStep('confirm')
  }

  // Tự động hoàn tất tạo đơn đặt sân sau khi PayOS xác nhận đã chuyển tiền thật thành công
  const handleCompleteBookingAfterPayment = async (orderCode) => {
    const bookingPayload = buildBookingPayload()
    if (!bookingPayload) {
      toast.error('Đã nhận thanh toán qua PayOS nhưng thiếu thông tin ca sân. Vui lòng liên hệ hỗ trợ hoặc xem lại số dư ví.')
      navigate('/wallet')
      return
    }

    setIsSubmitting(true)
    try {
      let createdBooking = null
      try {
        createdBooking = await createBooking(bookingPayload)
      } catch (apiErr) {
        console.error('[SplitPayment] createBooking thất bại sau khi PayOS thanh toán:', apiErr)
        toast.error(`Đã nhận thanh toán qua PayOS nhưng lỗi tạo đơn đặt sân:\n${apiErr?.message || 'Lỗi hệ thống'}\nĐiểm đã được lưu vào ví Escrow của bạn.`)
        navigate('/wallet')
        return
      }

      setBookingResult(createdBooking)
      console.log('[SplitPayment] ✅ Đặt sân thành công qua PayOS! Phản hồi từ máy chủ:', createdBooking)

      const bookingId =
        (typeof createdBooking === 'string' && isValidGuid(createdBooking) ? createdBooking : null) ||
        createdBooking?.id ||
        createdBooking?.bookingId ||
        createdBooking?.[0]?.bookingId ||
        createdBooking?.[0]?.id ||
        createdBooking?.bookings?.[0]?.bookingId ||
        createdBooking?.bookings?.[0]?.id ||
        createdBooking?.data?.id ||
        createdBooking?.data?.bookingId ||
        (typeof createdBooking?.data === 'string' && isValidGuid(createdBooking.data) ? createdBooking.data : null)
        if (bookingId) {
          try { localStorage.setItem('sportnexus_last_booking_id', bookingId) } catch { /* bỏ qua */ }
          saveBookingSessionWindow(createdBooking, {
            bookingId,
            slotLabel: slotTime,
            date: state.date,
            hours,
            numberOfSlots: bookingPayload.courtSlotIds?.length || bookingPayload.numberOfSlots || hours,
            totalAmount: Number(activeSlotData?.price) || totalAmount,
            courtId: findSubCourtId(state),
            courtName: subCourt,
            facilityId: state.facilityId,
            facilityName: courtName,
            selectedSlots: state.selectedSlots,
          })
        }

      let ticketTokenValue = '' // chỉ dùng mã thật từ qr-ticket; lỗi thì để trống

      if (isValidGuid(bookingId)) {
        try {
          const ticketRes = await getBookingQrTicket(bookingId)
          if (ticketRes) {
            setQrTicketData(ticketRes)
            ticketTokenValue = extractQrToken(ticketRes)
          }
        } catch (qrErr) {
          console.warn('[SplitPayment] getBookingQrTicket error:', qrErr)
        }
      }
      setQrToken(ticketTokenValue)

      // Cập nhật số dư ví
      try {
        const w = await getWallet()
        if (w && typeof w.balance === 'number') setWalletBalance(w.balance)
      } catch { /* bỏ qua: không ảnh hưởng luồng chính */ }

      if (paymentMode === 'split') {
        setBookingStatus('PENDING')
        setDeadlineSeconds(30 * 60)
      } else {
        setBookingStatus('PAID')
      }

      // Phát thông báo Đặt sân thành công & Giao dịch PayOS
      window.dispatchEvent(
        new CustomEvent('player_new_notification', {
          detail: {
            id: uid('book'),
            type: 'booking',
            icon: 'sports_tennis',
            color: paymentMode === 'split' ? '#D97706' : '#15803D',
            bg: paymentMode === 'split' ? '#FEF3C7' : '#EAF7EE',
            title: paymentMode === 'split'
              ? 'Đặt sân qua PayOS thành công (Trạng thái: PENDING)!'
              : 'Đặt sân & Thanh toán PayOS thành công (PAID)!',
            message: `Bạn đã giữ chỗ tại ${courtName} (${subCourt}).`,
            details: `Khung giờ: ${slotTime} (${displayBookingDate}) • Mã vé: #${ticketTokenValue} • Mã PayOS: #${orderCode || ''}`,
            time: 'Vừa xong',
            unread: true,
            link: '/checkin',
            linkText: 'Xem vé QR Pass',
            meta: { court: courtName, timeSlot: slotTime, token: ticketTokenValue },
          },
        })
      )

      window.dispatchEvent(
        new CustomEvent('player_new_notification', {
          detail: {
            id: uid('tx'),
            type: 'transaction',
            icon: 'receipt_long',
            color: '#0284C7',
            bg: '#E0F2FE',
            title: 'Thanh toán PayOS khớp lệnh thành công!',
            message: `Hệ thống Napas 24/7 đã khớp giao dịch chuyển tiền thật qua cổng PayOS cho cụm sân ${courtName}.`,
            details: `Số Điểm: ${formatVnd(payableAmount)} • Hợp đồng Escrow bảo chứng 100%`,
            time: 'Vừa xong',
            unread: true,
            link: '/wallet',
            linkText: 'Xem ví Escrow',
            meta: { amount: payableAmount, method: 'payos' },
          },
        })
      )

      setModalData({
        title: 'Thanh Toán PayOS & Đặt Sân Thành Công (PAID)!',
        desc: `Cổng PayOS đã khớp ${formatVnd(payableAmount)} chuyển khoản thành công. Đang xuất vé QR check-in...`,
        onClose: () => {
          setModalData(null)
          setStep('ticket_pass')
        },
      })

      setTimeout(() => {
        setModalData(null)
        setStep('ticket_pass')
      }, 1500)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Polling tự động kiểm tra thanh toán PayOS bằng tiền thật
  const completeBookingAfterPayment = useEffectEvent((orderCode) => handleCompleteBookingAfterPayment(orderCode))
  useEffect(() => {
    if (step !== 'bank_qr' || !payosSession?.orderCode) return undefined
    let active = true
    let timer = null

    const checkStatus = async () => {
      try {
        const data = await getDepositByOrderCode(payosSession.orderCode)
        if (!active) return
        const status = normalizeDepositStatus(data?.status)
        if (status === DEPOSIT_STATUS.SUCCESS) {
          clearPendingDeposit()
          await completeBookingAfterPayment(payosSession.orderCode)
          return
        }
        if (status === DEPOSIT_STATUS.CANCELLED || status === DEPOSIT_STATUS.FAILED) {
          clearPendingDeposit()
          toast.error(status === DEPOSIT_STATUS.CANCELLED ? 'Đơn thanh toán PayOS đã bị hủy.' : 'Thanh toán PayOS không thành công.')
          setStep('confirm')
          setPayosSession(null)
          return
        }
      } catch {
        // Tiếp tục thử lại trong chu kỳ polling
      }
      if (active) {
        timer = setTimeout(checkStatus, 2500)
      }
    }

    timer = setTimeout(checkStatus, 2500)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [step, payosSession, payosCheckAttempt])

  // Gửi mã check-in cho bạn chơi: dùng chia sẻ của thiết bị, không có thì sao chép vào clipboard.
  const handleSendCodeToFriends = async () => {
    if (isTicketQrDisabled) {
      toast.error('Mã vé QR đã bị vô hiệu hóa, không thể chia sẻ để check-in nữa.')
      return
    }
    const text = `Vé check-in SportNexus tại ${courtName}
Mã vé: #${qrToken}
Xem vé QR: ${window.location.origin}/qr-pass`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Vé check-in SportNexus', text })
        return
      }
      await navigator.clipboard.writeText(text)
      toast.success('Đã sao chép thông tin vé. Hãy dán gửi cho bạn chơi qua tin nhắn.')
    } catch (error) {
      if (error?.name !== 'AbortError') toast.error('Không chia sẻ được vé, vui lòng thử lại.')
    }
  }

  // Tải ảnh vé QR: lưu mã QR đang hiển thị thành file SVG.
  const handleDownloadTicketQr = () => {
    if (isTicketQrDisabled) {
      toast.error('Mã vé QR đã bị vô hiệu hóa, không thể tải xuống để check-in.')
      return
    }
    const svg = document.querySelector('.sp-ticket-qr-box svg')
    if (!svg) {
      toast.error('Chưa có mã QR để tải.')
      return
    }
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `ve-checkin-${qrToken}.svg`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="sp-page">
      {/* ===================== TOP HEADER & COUNTDOWN ===================== */}
      <div className="sp-header-wrapper">
        <div className="sp-nav-row">
          <button
            type="button"
            className="sp-back-btn"
            onClick={() => {
              if (step === 'bank_qr') setStep('confirm')
              else if (step === 'ticket_pass') navigate('/court-finder')
              else navigate('/court-finder')
            }}
            title="Quay lại"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>

          <div className="sp-title-area">
            <p className="sp-breadcrumb">
              {step === 'ticket_pass'
                ? 'ĐẶT SÂN / VÉ QR CHECK-IN SÂN'
                : step === 'bank_qr'
                ? 'ĐẶT SÂN / THANH TOÁN VIETQR NAPAS 24/7'
                : 'ĐẶT SÂN'}
            </p>
            <h1 className="snx-page-title sp-main-title">
              {step === 'ticket_pass'
                ? 'Vé Điện Tử & Mã QR Check-in Sân'
                : step === 'bank_qr'
                ? 'Quét Mã VietQR Chuyển Khoản Ngân Hàng'
                : 'Xác Nhận Đặt Sân'}
            </h1>

            {(step === 'confirm' || step === 'bank_qr') && hold && (
              <div className="sp-lock-bar sp-lock-bar--highlight">
                <div className="sp-lock-timer">
                  <div className="sp-timer-icon-wrap">
                    <span className="material-symbols-outlined sp-timer-icon">schedule</span>
                  </div>
                  <div className="sp-lock-info">
                    <span className="sp-lock-label">{hold === 'pending' ? 'ĐANG GIỮ CHỖ…' : 'SÂN ĐÃ TẠM KHÓA GIỮ CHỖ'}</span>
                    <span className="sp-lock-subtext">Hoàn tất thanh toán trước khi hết giờ, quá hạn ca sẽ được nhả cho người khác</span>
                  </div>
                  {hold !== 'pending' && (
                    <div className="sp-timer-digits-badge">
                      <span className="sp-timer-pulse-dot" />
                      <span className="sp-timer-digits">{formatTimer(holdSecondsLeft)}</span>
                    </div>
                  )}
                </div>
                <div className="sp-lock-guarantee">
                  <span className="material-symbols-outlined">verified_user</span>
                  <span>Chống đụng lịch 100%</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          PHẦN 1: MÀN HÌNH XÁC NHẬN ĐẶT SÂN & CHỌN PHƯƠNG THỨC THANH TOÁN
          ===================================================================== */}
      {step === 'confirm' && (
        <div className="sp-grid">
          {/* CỘT TRÁI */}
          <div className="sp-col-left">
            {/* Card 1: Cụm Sân & Lịch Thi Đấu Đã Khóa */}
            <section className="sp-card" aria-label="Cụm sân và lịch thi đấu đã khóa">
              <div className="sp-card-head">
                <div className="sp-head-left">
                  <div className="sp-head-icon">
                    <span className="material-symbols-outlined">sports_tennis</span>
                  </div>
                  <h2 className="sp-card-title">Cụm Sân &amp; Lịch Thi Đấu Đã Khóa</h2>
                </div>
                <span className="sp-badge-closed">ĐÃ CHỐT SLOT</span>
              </div>

              <div className="sp-court-box">
                <div className="sp-court-img-wrap">
                  <img src={courtImage} alt={courtName} className="sp-court-img" />
                  {floorType && (
                    <div className="sp-court-img-pill">
                      <span className="material-symbols-outlined">check_circle</span>
                      <span>{floorType}</span>
                    </div>
                  )}
                </div>

                <div className="sp-court-info">
                  <div className="sp-court-tags-row">
                    <span className="sp-tag-pro">{sportLabel}</span>
                    <span className="sp-location-text">
                      <span className="material-symbols-outlined">location_on</span>
                      {locationName}
                    </span>
                  </div>

                  <h3 className="sp-court-name">{courtName}</h3>
                  <p className="sp-court-address">{address}</p>

                  <div className="sp-court-stats-strip">
                    <div className="sp-stat-item">
                      <small>MÃ SÂN ({courtCount} SÂN)</small>
                      <strong title={subCourt}>{subCourt}</strong>
                      {courtCount > 1 && (
                        <span style={{ color: '#16a34a', fontWeight: 700 }}>{courtCount} sân cùng giờ</span>
                      )}
                    </div>
                    <div className="sp-stat-item">
                      <small>KHUNG GIỜ</small>
                      <strong>{slotTime}</strong>
                      <span>{displayBookingDate}</span>
                    </div>
                    <div className="sp-stat-item">
                      <small>TỔNG ĐIỂM ({hours}H)</small>
                      <strong className="sp-price-color">{formatVnd(totalAmount)}</strong>
                      <span>{courtCount > 1 ? `${courtCount} sân × ${formatVnd(unitPrice)}` : `${formatVnd(hourlyRate)}/giờ`}</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Card 2: Chọn Hình Thức Thanh Toán */}
            <section className="sp-card" aria-label="Chọn hình thức thanh toán">
              <div className="sp-card-head" style={{ marginBottom: 4 }}>
                <div className="sp-head-left">
                  <div className="sp-head-icon">
                    <span className="material-symbols-outlined">payments</span>
                  </div>
                  <h2 className="sp-card-title">Chọn Hình Thức Thanh Toán</h2>
                </div>
              </div>
              <p className="sp-card-subtitle">Chọn phương thức ký quỹ bảo chứng giao dịch</p>

              {/* Split / Full payment boxes */}
              <div className="sp-mode-grid">
                {/* Option: Thanh Toán Toàn Bộ */}
                <div
                  className={`sp-mode-box ${paymentMode === 'full' ? 'sp-mode-active' : ''}`}
                  onClick={() => setPaymentMode('full')}
                  role="button"
                  tabIndex={0}
                >
                  <div className="sp-mode-top">
                    <span className="sp-mode-radio-icon">
                      <span className="material-symbols-outlined">
                        {paymentMode === 'full' ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                    </span>
                    <span className="sp-mode-title">Thanh Toán Toàn Bộ</span>
                    <span className="sp-badge-default">Mặc định</span>
                  </div>
                  <div className="sp-mode-amount-row">
                    <small>SỐ ĐIỂM:</small>
                    <strong>{formatVnd(orderAmount)}</strong>
                  </div>
                </div>

                {/* Option: Thanh Toán Từng Người */}
                <div
                  className={`sp-mode-box ${paymentMode === 'split' ? 'sp-mode-active' : ''} ${isPackage ? 'sp-mode-locked' : ''}`}
                  onClick={() => handleSelectPaymentMode('split')}
                  role="button"
                  tabIndex={0}
                  aria-disabled={isPackage}
                  title={isPackage ? SPLIT_LOCKED_TEXT : undefined}
                >
                  <div className="sp-mode-top">
                    <span className="sp-mode-radio-icon">
                      <span className="material-symbols-outlined">
                        {paymentMode === 'split' ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                    </span>
                    <span className="sp-mode-title">Thanh Toán Từng Người</span>
                    <span className="sp-badge-count">
                      {isPackage ? 'Không áp dụng' : invitedFriends.length > 0 ? `${invitedFriends.length + 1} người` : 'Chia 2 người'}
                    </span>
                  </div>
                  <div className="sp-mode-amount-row">
                    <small>SỐ ĐIỂM:</small>
                    <strong className="sp-split-color">
                      {isPackage ? 'Gói định kỳ thanh toán một lần' : `${formatVnd(invitedFriends.length > 0 ? splitAmount : displaySplitAmount)} / người`}
                    </strong>
                  </div>
                </div>
              </div>

              {/* BƯỚC 1: TÌM BẠN BÈ THEO SỐ ĐIỆN THOẠI ĐỂ LẤY USERID (GET /api/accounts/lookup?phone=...) */}
              {paymentMode === 'split' && (
                <div className="sp-split-friends-section">
                  <div className="sp-split-title-row">
                    <div className="sp-split-title-left">
                      <span className="material-symbols-outlined" style={{ color: '#15803D' }}>group_add</span>
                      <span>Tìm &amp; Thêm Bạn Bè Cùng Thanh Toán</span>
                    </div>
                    <span className="sp-badge-count" style={{ background: '#DCFCE7', color: '#15803D' }}>
                      {invitedFriends.length + 1} người trong đơn
                    </span>
                  </div>

                  {invitedFriends.length === 0 && (
                    <div style={{ padding: '10px 14px', background: '#FEF3C7', border: '1px solid #FCD34D', borderRadius: '10px', color: '#92400E', fontSize: '12.5px', marginBottom: '12px' }}>
                      ⚠️ <strong>Chưa có bạn bè trong nhóm cùng thanh toán.</strong> Vui lòng nhập số điện thoại của bạn chơi để cùng thanh toán (tối thiểu 2 người).
                    </div>
                  )}

                  {/* Input tra cứu số điện thoại */}
                  <form className="sp-phone-search-row" onSubmit={handleSearchFriend}>
                    <input
                      type="tel"
                      className="sp-phone-search-input"
                      placeholder="Nhập số điện thoại bạn bè (vd: 0912345678)..."
                      inputMode="numeric"
                      maxLength={12}
                      value={lookupPhone}
                      onChange={(e) => { setLookupPhone(e.target.value.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '')); setLookupError(null) }}
                    />
                    <button
                      type="submit"
                      className="sp-phone-search-btn"
                      disabled={lookupLoading || !lookupPhone.trim()}
                    >
                      <span className={`material-symbols-outlined ${lookupLoading ? 'animate-spin' : ''}`}>
                        {lookupLoading ? 'sync' : 'search'}
                      </span>
                      <span>{lookupLoading ? 'Đang tìm...' : 'Tra cứu'}</span>
                    </button>
                  </form>

                  {lookupError && (
                    <div style={{ padding: '8px 12px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px', color: '#B91C1C', fontSize: '12px', marginBottom: '10px' }}>
                      ⚠️ {lookupError}
                    </div>
                  )}

                  {/* Kết quả tìm kiếm bạn bè từ API */}
                  {lookupResult && (
                    <div className="sp-friend-result-card">
                      <div className="sp-friend-info-left">
                        <div className="sp-friend-avatar">
                          {(lookupResult.fullName || 'U').slice(0, 2).toUpperCase()}
                        </div>
                        <div className="sp-friend-names">
                          <div className="sp-friend-name">{lookupResult.fullName}</div>
                          <div className="sp-friend-phone">SĐT (đã che): {maskPhone(lookupResult.phone)}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="sp-btn-add-friend"
                        onClick={() => handleAddInvitedFriend(lookupResult)}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>person_add</span>
                        <span>Thêm vào nhóm cùng thanh toán</span>
                      </button>
                    </div>
                  )}

                  {/* Danh sách người tham gia */}
                  <div className="sp-friends-list">
                    {/* Host (Người tạo đơn) */}
                    <div className="sp-friend-item-row" style={{ background: '#F0FDF4', borderColor: '#BBF7D0' }}>
                      <div className="sp-friend-item-left">
                        <div className="sp-friend-avatar" style={{ background: '#15803D' }}>BẠN</div>
                        <div>
                          <div className="sp-friend-name">Bạn (Chủ Nhóm Đặt Sân)</div>
                          <div className="sp-friend-phone">Người tạo trả phần của mình ngay khi tạo đơn</div>
                        </div>
                      </div>
                      <div className="sp-friend-item-right">
                        <strong className="sp-friend-share-amt">{formatVnd(splitAmount)}</strong>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#15803D', background: '#DCFCE7', padding: '3px 8px', borderRadius: 6 }}>
                          Người tạo đơn
                        </span>
                      </div>
                    </div>

                    {/* Bạn bè được mời */}
                    {invitedFriends.map((friend) => (
                      <div key={friend.id} className="sp-friend-item-row">
                        <div className="sp-friend-item-left">
                          <div className="sp-friend-avatar" style={{ background: '#0284C7' }}>
                            {(friend.fullName || 'U').slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="sp-friend-name">{friend.fullName}</div>
                            <div className="sp-friend-phone">SĐT (đã che): {maskPhone(friend.phone)}</div>
                          </div>
                        </div>
                        <div className="sp-friend-item-right">
                          <strong className="sp-friend-share-amt">{formatVnd(splitAmount)}</strong>
                          <button
                            type="button"
                            className="sp-btn-remove-friend"
                            title="Xóa bạn này khỏi đơn cùng thanh toán"
                            onClick={() => handleRemoveInvitedFriend(friend.id)}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Bảng tóm tắt chia tiền */}
                  <div className="sp-split-summary-box">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>Tổng Điểm: {formatVnd(orderAmount)} ÷ {invitedFriends.length + 1} người</strong>
                      <strong style={{ fontSize: 14, color: '#15803D' }}>= {formatVnd(splitAmount)} / người</strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Sub-section: Kênh / Phương Thức Thanh Toán */}
              <div className="sp-channel-head">
                <div className="sp-channel-title">
                  <span className="material-symbols-outlined">account_balance</span>
                  <span>Kênh / Phương Thức Thanh Toán</span>
                </div>
                <span className="sp-pill-amber">
                  <span className="material-symbols-outlined">schedule</span>
                  Giữ chỗ 15 phút
                </span>
              </div>

              <div className="sp-channel-list">
                {/* Channel 1: Escrow Wallet */}
                <div
                  className={`sp-channel-row ${paymentChannel === 'escrow' ? 'sp-channel-active' : ''}`}
                  onClick={() => setPaymentChannel('escrow')}
                  role="button"
                  tabIndex={0}
                >
                  <div className="sp-channel-left">
                    <span className="sp-channel-radio-icon">
                      <span className="material-symbols-outlined">
                        {paymentChannel === 'escrow' ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                    </span>
                    <div className="sp-channel-logo-sq">
                      <span className="material-symbols-outlined">account_balance_wallet</span>
                    </div>
                    <div className="sp-channel-texts">
                      <div className="sp-channel-title-row">
                        <span className="sp-channel-name">Thanh toán qua ví Escrow</span>
                        <span className="sp-badge-recommend">Khuyên dùng</span>
                      </div>
                      <span className="sp-channel-sub">
                        Số dư ví: <strong>{formatVnd(walletBalance)}</strong> • Ký quỹ (frozenBalance): <strong>{formatVnd(frozenBalance)}</strong>
                      </span>
                      {walletBalance < payableAmount && (
                        <div style={{ marginTop: '8px', padding: '8px 12px', background: '#FEF3C7', border: '1px solid #FCD34D', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <span style={{ fontSize: '12px', color: '#92400E', fontWeight: 600 }}>
                            ⚠️ Số dư ví ({formatVnd(walletBalance)}) không đủ ({formatVnd(payableAmount)})
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate('/wallet', {
                                state: {
                                  suggestedAmount: Math.max(10000, payableAmount - (walletBalance || 0)),
                                  returnTo: {
                                    path: '/split-payment',
                                    state: location.state,
                                    label: 'Quay lại đặt sân',
                                  },
                                },
                              })
                            }}
                            style={{
                              padding: '5px 12px',
                              background: '#15803D',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '8px',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>account_balance_wallet</span>
                            <span>Nạp tiền ngay (PayOS)</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="sp-pill-time-limit">
                    <span className="material-symbols-outlined">schedule</span>
                    <span>Thời gian giới hạn là 15 phút</span>
                  </div>
                </div>

                {/* Channel 2: PayOS / VietQR */}
                <div
                  className={`sp-channel-row ${paymentChannel === 'bank' ? 'sp-channel-active' : ''}`}
                  onClick={() => setPaymentChannel('bank')}
                  role="button"
                  tabIndex={0}
                >
                  <div className="sp-channel-left">
                    <span className="sp-channel-radio-icon">
                      <span className="material-symbols-outlined">
                        {paymentChannel === 'bank' ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                    </span>
                    <div className="sp-channel-logo-sq">
                      <span className="material-symbols-outlined">qr_code_2</span>
                    </div>
                    <div className="sp-channel-texts">
                      <div className="sp-channel-title-row">
                        <span className="sp-channel-name">Thanh toán trực tiếp qua cổng PayOS</span>
                        <span className="sp-badge-napas" style={{ background: '#DCFCE7', color: '#15803D', borderColor: '#86EFAC' }}>
                          VietQR / Napas 24/7 • Tiền thật
                        </span>
                      </div>
                      <span className="sp-channel-sub">
                        Tạo mã VietQR cổng PayOS thanh toán bằng tiền thật, tự động kích hoạt vé
                      </span>
                    </div>
                  </div>

                  <div className="sp-pill-time-limit">
                    <span className="material-symbols-outlined">schedule</span>
                    <span>Thời gian giới hạn là 15 phút</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Card 3: Ghi chú cho Quản lý sân (Tùy chọn) */}
            <section className="sp-card" aria-label="Ghi chú cho quản lý sân">
              <div className="sp-card-head" style={{ marginBottom: 12 }}>
                <div className="sp-head-left">
                  <span className="material-symbols-outlined" style={{ color: 'var(--sp-green)' }}>
                    edit_note
                  </span>
                  <h2 className="sp-card-title">Ghi chú cho Quản lý sân (Tùy chọn)</h2>
                </div>
              </div>
              <textarea
                className="sp-note-input"
                rows={2}
                value={note}
                placeholder="Ghi chú thêm cho quản lý sân nếu có..."
                onChange={(e) => setNote(e.target.value)}
              />
            </section>
          </div>

          {/* CỘT PHẢI */}
          <div className="sp-col-right">
            {/* Card 1: Thông tin người đặt sân */}
            <section className="sp-card" aria-label="Thông tin người đặt sân">
              <div className="sp-card-head" style={{ marginBottom: 14 }}>
                <div className="sp-head-left">
                  <span className="material-symbols-outlined" style={{ color: 'var(--sp-green)' }}>
                    person
                  </span>
                  <h2 className="sp-card-title">Thông tin người đặt sân</h2>
                </div>
              </div>

              <div className="sp-user-row">
                <div className="sp-user-avatar">{initialsOf(currentUser?.name)}</div>
                <div className="sp-user-details">
                  <p className="sp-user-name">{currentUser?.name || 'Bạn'}</p>
                  <p className="sp-user-contact">{[currentUser?.phone, currentUser?.email].filter(Boolean).join(' • ') || '—'}</p>
                </div>
              </div>

              <div className="sp-user-stats-grid">
                <div className="sp-user-stat-card">
                  <small>TRÌNH ĐỘ</small>
                  <strong>
                    {state.sport
                      ? eloText(standing.forSport(state.sport), SPORT_LABELS[state.sport] || String(state.sport))
                      : eloText(standing.best)}
                  </strong>
                </div>
                <div className="sp-user-stat-card">
                  <small>ĐIỂM FAIRPLAY</small>
                  <strong className="sp-fairplay-color">⭐ {fairPlayScoreOf(standing.fairPlay) ?? '—'}/100</strong>
                </div>
              </div>
            </section>

            {/* Card 2: Chi Tiết Quyết Toán & Xác Nhận */}
            <section className="sp-card" aria-label="Chi tiết quyết toán và xác nhận">
              <div className="sp-settlement-head">
                <div className="sp-settlement-title-row">
                  <span className="material-symbols-outlined sp-settlement-icon">
                    receipt_long
                  </span>
                  <h2 className="sp-card-title">Chi Tiết Quyết Toán &amp; Xác Nhận</h2>
                </div>
                <div className="sp-settlement-badge-row">
                  <span className="sp-time-badge">
                    <span className="material-symbols-outlined" style={{ fontSize: 13 }}>schedule</span>
                    {hours} GIỜ THI ĐẤU
                  </span>
                </div>
              </div>

              <div className="sp-receipt-rows">
                <div className="sp-receipt-line sp-receipt-line--court">
                  <div className="sp-receipt-court-header">
                    <span className="sp-receipt-court-name">
                      Phí thuê {courtCount > 1 ? `${courtCount} sân` : subCourt}
                    </span>
                    <span className="sp-receipt-price-nowrap">{formatVnd(totalAmount)}</span>
                  </div>
                  <div className="sp-receipt-slot-highlight">
                    <span className="material-symbols-outlined">schedule</span>
                    <strong>{slotTime}</strong>
                    <span>• {displayBookingDate} {courtCount > 1 ? `(${courtCount} sân × ${formatVnd(unitPrice)})` : ''}</span>
                  </div>
                  {recurring && (
                    <div className="sp-receipt-recurring">
                      <strong>Đặt định kỳ: {recurring.weekdays.join(', ')} · {recurring.weeks} tuần ({recurring.dates.length} buổi)</strong>
                      <span>{recurring.dates.join(' · ')}</span>
                      <span className="sp-receipt-recurring-note">Đơn đặt định kỳ không thể hủy sau khi đặt.</span>
                    </div>
                  )}
                </div>
                {/* Giảm giá đặt gói: gạch giá cũ + giá mới màu đỏ, hoặc gợi ý chọn thêm N ca */}
                <BulkDiscountNote total={totalAmount} isPackage={isPackage} percent={state.bulkDiscountPercent} />
              </div>

              {/* Mã giảm giá của tôi: chọn 1 voucher, BE trừ khi tạo đơn */}
              <div className="sp-voucher">
                <label htmlFor="sp-voucher-select" className="sp-voucher-label">
                  <span className="material-symbols-outlined">confirmation_number</span>
                  Mã giảm giá
                </label>
                {!voucherList.loaded ? (
                  <p className="sp-voucher-hint">Đang tải voucher…</p>
                ) : voucherList.error ? (
                  <p className="sp-voucher-hint sp-voucher-error">{voucherList.error}</p>
                ) : voucherList.items.length === 0 ? (
                  <p className="sp-voucher-hint">Bạn chưa có voucher nào dùng được.</p>
                ) : paymentMode === 'split' ? (
                  <p className="sp-voucher-hint">Voucher không áp dụng cho đơn chia tiền.</p>
                ) : voucherBlockedReason ? (
                  <p className="sp-voucher-hint">{voucherBlockedReason}</p>
                ) : (
                  <>
                    <select
                      id="sp-voucher-select"
                      value={selectedVoucher?.id || ''}
                      onChange={(e) => setSelectedVoucherId(e.target.value)}
                      disabled={isSubmitting || paymentMode === 'split'}
                    >
                      <option value="">Không dùng voucher</option>
                      {voucherList.items.map((v) => (
                        // Mã chỉ dùng tại cơ sở khác: hiện mờ, không chọn được
                        <option key={v.id} value={v.id} disabled={!voucherFitsFacility(v)}>
                          Giảm {v.discountPercent}%{v.expiresAt ? ` · HSD ${new Date(v.expiresAt).toLocaleDateString('vi-VN')}` : ''}
                          {v.facilityId ? ` · Chỉ áp dụng tại ${v.facilityName || 'cơ sở khác'}` : ''}
                        </option>
                      ))}
                    </select>
                    {selectedVoucher && (
                      <p className="sp-voucher-applied">
                        Giảm {selectedVoucher.discountPercent}%: <strong>-{formatVnd(voucherDiscount)}</strong>
                        <span>Số tiền giảm chính xác do hệ thống tính khi tạo đơn.</span>
                      </p>
                    )}
                  </>
                )}
              </div>

              <div className="sp-receipt-divider" />

              <div className="sp-receipt-total-row">
                <div className="sp-total-labels">
                  <span className="sp-total-head">{isPackage ? 'TỔNG TIỀN CẦN THANH TOÁN TRẢ TRƯỚC' : 'TỔNG THANH TOÁN KỲ NÀY'}</span>
                  <span className="sp-total-sub">
                    {paymentMode === 'full' ? 'Ký quỹ 100% toàn bộ phí sân' : `Ký quỹ phần của bạn (1/${totalParticipantCount}) phí sân`}
                  </span>
                </div>
                <strong className="sp-total-value">{formatVnd(payableAmount)}</strong>
              </div>

              {/* Action buttons */}
              <button
                type="button"
                className="sp-btn-confirm"
                onClick={handleConfirmCheckout}
                disabled={isSubmitting}
                id="sp-confirm-checkout"
              >
                <span className={`material-symbols-outlined ${isSubmitting ? 'animate-spin' : ''}`}>
                  {isSubmitting ? 'sync' : 'check_circle'}
                </span>
                <span>
                  {isSubmitting ? 'Đang gửi yêu cầu đặt sân (POST /bookings)...' : isPackage ? `Thanh toán ngay ${formatVnd(payableAmount)}` : 'Xác nhận thanh toán & lấy vé QR'}
                </span>
              </button>

              <button
                type="button"
                className="sp-btn-cancel"
                onClick={() => navigate('/court-finder')}
                id="sp-cancel-checkout"
              >
                <span>Quay lại chọn giờ khác / hủy đặt</span>
              </button>

              {/* Escrow Guarantee Statement */}
              <div className="sp-escrow-box">
                <span className="material-symbols-outlined">verified_user</span>
                <p className="sp-escrow-text">
                  <strong>Bảo chứng Escrow 100%:</strong> Điểm được giữ tại Hợp đồng Ký quỹ thông minh SportNexus.
                  Chủ sân chỉ nhận Điểm sau khi hết ca 24 giờ (thời hạn khiếu nại). Vé điện tử được gửi kèm qua email.
                </p>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* =====================================================================
          PHẦN 2: MÀN HÌNH THANH TOÁN TRỰC TIẾP QUA CỔNG PAYOS (TIỀN THẬT)
          ===================================================================== */}
      {step === 'bank_qr' && (
        <div className="sp-bank-container">
          {/* Cột Trái: Mã QR PayOS thật */}
          <div className="sp-bank-qr-card">
            <span className="sp-vietqr-header-pill" style={{ background: '#15803D' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                qr_code_scanner
              </span>
              VietQR Napas 24/7 • PayOS
            </span>

            <div className="sp-bank-qr-frame">
              {payosSession?.qrCode ? (
                <QRCodeSVG
                  value={payosSession.qrCode}
                  size={216}
                  level="M"
                  style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
                />
              ) : (
                <div style={{ textAlign: 'center', padding: '16px' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '48px', color: '#15803D' }}>
                    open_in_new
                  </span>
                  <p style={{ fontSize: '12px', fontWeight: 600, color: '#374151', marginTop: '6px' }}>
                    Nhấn nút bên dưới để mở trang thanh toán PayOS
                  </p>
                </div>
              )}
            </div>

            <div className="sp-bank-qr-amount-pill">
              <small>Số tiền thanh toán PayOS:</small>
              <strong>{new Intl.NumberFormat('vi-VN').format(payosSession?.amount || payableAmount)} đ</strong>
            </div>

            <p style={{ fontSize: 11.5, color: '#6b7280', marginTop: 12, lineHeight: 1.4 }}>
              Mở ứng dụng ngân hàng bất kỳ để quét mã VietQR. Hệ thống PayOS sẽ tự động khớp lệnh ngay khi nhận được tiền.
            </p>
          </div>

          {/* Cột Phải: Thông tin thanh toán PayOS và các nút thao tác */}
          <div className="sp-bank-details-panel">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span className="material-symbols-outlined" style={{ color: '#15803D', fontSize: 24 }}>verified_user</span>
                <h2 className="sp-bank-info-title" style={{ margin: 0 }}>Cổng Thanh Toán PayOS (Napas 24/7)</h2>
              </div>
              <p className="sp-bank-info-subtitle">
                Đang chờ bạn quét mã thanh toán... Hệ thống tự động kích hoạt vé ngay khi PayOS gửi xác nhận.
              </p>

              <div className="sp-bank-fields-grid">
                <div className="sp-bank-field-row">
                  <span className="sp-bank-field-label">Mã đơn PayOS:</span>
                  <div className="sp-bank-field-val">
                    <strong style={{ fontFamily: 'monospace' }}>#{payosSession?.orderCode || 'Đang tạo...'}</strong>
                  </div>
                </div>

                <div className="sp-bank-field-row">
                  <span className="sp-bank-field-label">Số tiền:</span>
                  <div className="sp-bank-field-val">
                    <strong style={{ color: '#2f5d12', fontSize: 16 }}>{new Intl.NumberFormat('vi-VN').format(payosSession?.amount || payableAmount)} đ</strong>
                    <button
                      type="button"
                      className="sp-btn-copy"
                      onClick={() => handleCopy(String(payosSession?.amount || payableAmount), 'amount')}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 13 }}>
                        {copiedField === 'amount' ? 'check' : 'content_copy'}
                      </span>
                      {copiedField === 'amount' ? 'Đã sao chép' : 'Sao chép'}
                    </button>
                  </div>
                </div>

                {payosSession?.description && (
                  <div className="sp-bank-field-row">
                    <span className="sp-bank-field-label">Nội dung chuyển khoản:</span>
                    <div className="sp-bank-field-val">
                      <strong style={{ color: '#c2410c' }}>{payosSession.description}</strong>
                      <button
                        type="button"
                        className="sp-btn-copy"
                        onClick={() => handleCopy(payosSession.description, 'memo')}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 13 }}>
                          {copiedField === 'memo' ? 'check' : 'content_copy'}
                        </span>
                        {copiedField === 'memo' ? 'Đã sao chép' : 'Sao chép'}
                      </button>
                    </div>
                  </div>
                )}

                {payosSession?.accountName && (
                  <div className="sp-bank-field-row">
                    <span className="sp-bank-field-label">Đơn vị thụ hưởng:</span>
                    <div className="sp-bank-field-val">
                      <strong>{payosSession.accountName}</strong>
                    </div>
                  </div>
                )}

                <div className="sp-bank-field-row" style={{ background: '#F0FDF4', borderColor: '#BBF7D0' }}>
                  <span className="sp-bank-field-label">Trạng thái xác thực:</span>
                  <div className="sp-bank-field-val" style={{ color: '#15803D', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span className="material-symbols-outlined animate-spin" style={{ fontSize: '16px' }}>sync</span>
                    <span>Đang chờ chuyển khoản từ PayOS...</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="sp-bank-actions" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {payosSession?.checkoutUrl && (
                  <button
                    type="button"
                    className="sp-btn-confirm"
                    style={{ flex: 1, minWidth: '180px', margin: 0, background: '#15803D' }}
                    onClick={() => {
                      window.location.href = payosSession.checkoutUrl
                    }}
                  >
                    <span className="material-symbols-outlined">open_in_new</span>
                    <span>Mở trang thanh toán PayOS</span>
                  </button>
                )}

                <button
                  type="button"
                  className="sp-btn-confirm"
                  style={{ flex: 1, minWidth: '160px', margin: 0, background: '#0284C7' }}
                  onClick={() => setPayosCheckAttempt((n) => n + 1)}
                >
                  <span className="material-symbols-outlined">refresh</span>
                  <span>Kiểm tra lại trạng thái</span>
                </button>
              </div>

              <button
                type="button"
                className="sp-btn-cancel"
                style={{ width: '100%', margin: 0, padding: '12px 20px', background: '#6b7280' }}
                onClick={handleCancelPayOS}
              >
                <span>Hủy thanh toán PayOS &amp; Quay lại</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          PHẦN 3: GIAO DIỆN XUẤT MÃ QR CỐ ĐỊNH & TOÀN BỘ THÔNG TIN ĐÃ ĐẶT
          ===================================================================== */}
      {step === 'ticket_pass' && (
        <div className="sp-pass-grid">
          {/* CỘT TRÁI: THẺ MÃ QR CHECK-IN CỐ ĐỊNH & CÁC NÚT TƯƠNG TÁC QR */}
          <div className="sp-ticket-col">
            <div className="sp-ticket-card">
              {/* 4 TRẠNG THÁI ĐƠN CHUẨN: PENDING | PAID | CHECKED_IN | CANCELLED */}
              {bookingStatus === 'PENDING' && (
                <div className="sp-status-card sp-status-card--pending">
                  <div className="sp-status-icon-wrap">
                    <span className="material-symbols-outlined animate-spin">schedule</span>
                  </div>
                  <div className="sp-status-info">
                    <div className="sp-status-head-row">
                      <span className="sp-status-title">PENDING • Đơn cùng thanh toán đang chờ người được mời góp</span>
                      <span className="sp-deadline-badge">
                        <span className="material-symbols-outlined" style={{ fontSize: 13 }}>timer</span>
                        HẠN GÓP: {formatTimer(deadlineSeconds)}
                      </span>
                    </div>
                    <div className="sp-status-desc">
                      Người tạo đã thanh toán phần của mình ({formatVnd(payableAmount)}). Hạn góp Điểm cho bạn bè là 30 phút. Quá hạn mà chưa đủ thì hệ thống sẽ tự động hủy đơn và hoàn 100% Điểm cho mọi người đã đóng.
                    </div>

                    {/* Danh sách người tham gia góp tiền */}
                    <div className="sp-participants-panel">
                      <div className="sp-participants-title">
                        <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#D97706' }}>group</span>
                        <span>Tiến độ góp Điểm ({invitedFriends.filter(f => f.status === 'PAID').length + 1} / {invitedFriends.length + 1} người đã đóng)</span>
                      </div>

                      {/* Host */}
                      <div className="sp-part-row">
                        <div className="sp-part-left">
                          <span className="material-symbols-outlined" style={{ color: '#15803D', fontSize: 18 }}>check_circle</span>
                          <strong>Bạn (Chủ Nhóm Đặt Sân)</strong>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span>{formatVnd(splitAmount)}</span>
                          <span className="sp-part-status-badge sp-part-status--paid">ĐÃ TRẢ (KÝ QUỸ ESCROW)</span>
                        </div>
                      </div>

                      {/* Invited friends */}
                      {invitedFriends.map((f) => (
                        <div key={f.id} className="sp-part-row">
                          <div className="sp-part-left">
                            <span
                              className="material-symbols-outlined"
                              style={{ color: f.status === 'PAID' ? '#15803D' : '#D97706', fontSize: 18 }}
                            >
                              {f.status === 'PAID' ? 'check_circle' : 'hourglass_empty'}
                            </span>
                            <span>{f.fullName} ({maskPhone(f.phone)})</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span>{formatVnd(splitAmount)}</span>
                            {f.status === 'PAID' ? (
                              <span className="sp-part-status-badge sp-part-status--paid">ĐÃ GÓP ĐIỂM</span>
                            ) : (
                              <>
                                <span className="sp-part-status-badge sp-part-status--pending">CHỜ GÓP</span>
                                <button
                                  type="button"
                                  className="sp-btn-sim-join"
                                  title="Bạn chơi tự góp Điểm từ tài khoản của họ. Bấm để cập nhật trạng thái mới nhất."
                                  disabled={syncingParticipants}
                                  onClick={handleRefreshParticipants}
                                >
                                  <span className="material-symbols-outlined" style={{ fontSize: 13 }}>refresh</span>
                                  <span>{syncingParticipants ? 'Đang cập nhật…' : 'Cập nhật'}</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}

                      {/* Tùy chọn: Người tạo trả nốt phần của người chưa góp để xác nhận đơn ngay */}
                      {invitedFriends.some(f => f.status !== 'PAID') && (
                        <button
                          type="button"
                          className="sp-btn-pay-remaining"
                          disabled={isPayingRemaining}
                          onClick={handlePayRemaining}
                        >
                          <span className="material-symbols-outlined">payments</span>
                          <span>
                            {isPayingRemaining
                              ? 'Đang thanh toán nốt phần còn lại...'
                              : `Trả nốt phần chưa góp (${formatVnd(invitedFriends.filter(f => f.status !== 'PAID').length * splitAmount)}) để xác nhận đơn ngay`}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {bookingStatus === 'PAID' && (
                <div className="sp-status-card sp-status-card--paid" style={{ display: 'none' }}>
                  <div className="sp-status-icon-wrap">
                    <span className="material-symbols-outlined">verified</span>
                  </div>
                  <div className="sp-status-info">
                    <div className="sp-status-head-row">
                      <span className="sp-status-title">PAID • Đã thanh toán đủ, giữ chỗ thành công</span>
                      <span style={{ fontSize: 11, fontWeight: 700, background: '#DCFCE7', color: '#15803D', padding: '3px 8px', borderRadius: 10 }}>
                        ĐÃ KHÓA SÂN
                      </span>
                    </div>
                    <div className="sp-status-desc">
                      Đã thanh toán đủ phí sân, giữ chỗ thành công. Điểm được bảo chứng an toàn 100% trong quỹ Escrow SportNexus.
                    </div>
                  </div>
                </div>
              )}

              {bookingStatus === 'CHECKED_IN' && (
                <div className="sp-status-card sp-status-card--checkedin">
                  <div className="sp-status-icon-wrap">
                    <span className="material-symbols-outlined">how_to_reg</span>
                  </div>
                  <div className="sp-status-info">
                    <div className="sp-status-head-row">
                      <span className="sp-status-title">CHECKED_IN • Đã check-in tại sân</span>
                    </div>
                    <div className="sp-status-desc">
                      Bạn đã hoàn tất quét mã QR check-in tại cổng sân thi đấu.
                    </div>
                  </div>
                </div>
              )}

              {bookingStatus === 'CANCELLED' && (
                <div className="sp-status-card sp-status-card--cancelled">
                  <div className="sp-status-icon-wrap">
                    <span className="material-symbols-outlined">cancel</span>
                  </div>
                  <div className="sp-status-info">
                    <div className="sp-status-head-row">
                      <span className="sp-status-title">CANCELLED • Đã hủy đơn đặt sân</span>
                    </div>
                    <div className="sp-status-desc">
                      Đơn đặt sân này đã bị hủy (người đặt, chủ sân, Admin hủy hoặc quá hạn góp Điểm). Điểm đã được xử lý hoàn trả theo quy định.
                    </div>
                  </div>
                </div>
              )}

              <h2 className="sp-ticket-title">Vé QR Check-in Vào Cụm Sân</h2>
              <p className="sp-ticket-sub">
                Đưa mã QR này cho chủ sân hoặc quầy lễ tân quét khi tới sân
              </p>

              {/* Khung mã QR cố định với hiệu ứng laser */}
              <div
                className="sp-ticket-qr-box"
                style={{
                  opacity: bookingStatus === 'CANCELLED' ? 0.55 : 1,
                  cursor: isTicketQrDisabled ? 'not-allowed' : 'default',
                }}
              >
                {bookingStatus === 'PAID' && !isTicketQrDisabled && <div className="sp-ticket-laser-line" />}

                {bookingStatus === 'PENDING' && !isTicketQrDisabled && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'rgba(255, 255, 255, 0.88)',
                      backdropFilter: 'blur(3px)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 2,
                      padding: 16,
                      textAlign: 'center',
                      gap: 6,
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 32, color: '#D97706' }}>lock_clock</span>
                    <strong style={{ fontSize: 13, color: '#92400E' }}>Mã QR Tạm Khóa</strong>
                    <span style={{ fontSize: 11, color: '#78350F' }}>
                      Đang chờ bạn bè góp đủ Điểm để kích hoạt mã vé QR check-in cổng sân.
                    </span>
                  </div>
                )}

                {isTicketCheckedIn && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'rgba(240, 253, 244, 0.78)',
                      backdropFilter: 'blur(2px)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 2,
                      padding: 16,
                      textAlign: 'center',
                      gap: 6,
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 36, color: '#15803D' }}>verified</span>
                    <strong style={{ fontSize: 13.5, color: '#14532D' }}>ĐÃ CHECK-IN • VÔ HIỆU HÓA MÃ QR</strong>
                    <span style={{ fontSize: 11.5, color: '#166534' }}>
                      Sân đã được check-in, mã QR đã bị vô hiệu hóa và không thể check-in được nữa
                    </span>
                  </div>
                )}

                {isTicketExpiredNoCheckIn && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'rgba(255, 251, 235, 0.84)',
                      backdropFilter: 'blur(2px)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 2,
                      padding: 16,
                      textAlign: 'center',
                      gap: 6,
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 36, color: '#D97706' }}>timer_off</span>
                    <strong style={{ fontSize: 13.5, color: '#92400E' }}>QUÁ GIỜ CHƯA CHECK-IN • VÔ HIỆU HÓA</strong>
                    <span style={{ fontSize: 11.5, color: '#78350F' }}>
                      Sân đã vượt quá khung giờ mà không có người chơi nào check-in
                    </span>
                  </div>
                )}

                {bookingStatus === 'CANCELLED' && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'rgba(254, 242, 242, 0.92)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 2,
                      padding: 16,
                      textAlign: 'center',
                      gap: 6,
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 36, color: '#DC2626' }}>cancel</span>
                    <strong style={{ fontSize: 14, color: '#991B1B' }}>ĐƠN ĐÃ BỊ HỦY</strong>
                    <span style={{ fontSize: 11.5, color: '#7F1D1D' }}>Vé không còn hiệu lực check-in</span>
                  </div>
                )}

                <div
                  className="sp-qr-svg-wrap"
                  style={{
                    filter: isTicketQrDisabled ? 'blur(5px) grayscale(100%)' : 'none',
                    opacity: isTicketQrDisabled ? 0.28 : 1,
                    pointerEvents: isTicketQrDisabled ? 'none' : 'auto',
                    userSelect: isTicketQrDisabled ? 'none' : 'auto',
                    transition: 'filter 0.25s ease, opacity 0.25s ease',
                  }}
                >
                  {/* Mã QR thật từ qrToken của vé (GET /bookings/{id}/qr-ticket); chủ sân quét mã này để check-in */}
                  {qrToken || isTicketQrDisabled ? (
                    <QRCodeSVG
                      value={isTicketQrDisabled ? 'DISABLED-QR-TICKET' : qrToken}
                      size={200}
                      level="M"
                      fgColor={isTicketQrDisabled ? '#64748B' : '#14532d'}
                      style={{ width: '100%', height: '100%' }}
                    />
                  ) : (
                    <div style={{ display: 'grid', placeItems: 'center', height: '100%', textAlign: 'center', color: '#6b7280', fontSize: 12 }}>Chưa lấy được mã vé. Mở trang Vé check-in QR để xem lại.</div>
                  )}
                </div>
              </div>

              {/* Thông tin mã QR check-in cố định sau khi đặt sân thành công */}
              <div className="sp-ticket-timer-bar" style={{ display: 'none' }}>
                <div className="sp-timer-bar-left">
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      background: bookingStatus === 'PENDING' ? '#FEF3C7' : bookingStatus === 'CANCELLED' ? '#FEE2E2' : '#DCFCE7',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: bookingStatus === 'PENDING' ? '#D97706' : bookingStatus === 'CANCELLED' ? '#DC2626' : '#15803D',
                      flexShrink: 0,
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
                      {bookingStatus === 'PENDING' ? 'schedule' : bookingStatus === 'CANCELLED' ? 'cancel' : 'verified'}
                    </span>
                  </div>

                  <div className="sp-timer-text-wrap">
                    <strong>
                      Trạng thái đơn: {bookingStatus} {bookingStatus === 'PENDING' ? '(Chờ góp Điểm)' : '(Bảo chứng Escrow)'}
                    </strong>
                    <small>
                      {bookingStatus === 'PENDING'
                        ? `Đã góp: ${formatVnd(payableAmount)} • Còn thiếu: ${formatVnd(invitedFriends.filter(f => f.status !== 'PAID').length * splitAmount)}`
                        : `Điểm được giữ trong frozenBalance (${formatVnd(payableAmount)}) tới khi chơi xong`}
                    </small>
                  </div>
                </div>
              </div>

              <div
                className="sp-ticket-token-id"
                style={{
                  marginTop: '18px',
                  width: '100%',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '14px',
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  textAlign: 'left',
                  opacity: isTicketQrDisabled ? 0.65 : 1,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 800, color: '#64748B', letterSpacing: '0.5px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '15px', color: isTicketQrDisabled ? '#64748B' : '#15803D' }}>
                      {isTicketQrDisabled ? 'block' : 'confirmation_number'}
                    </span>
                    {isTicketQrDisabled ? 'MÃ VÉ CHECK-IN (ĐÃ VÔ HIỆU HÓA)' : 'MÃ VÉ CHECK-IN'}
                  </span>
                  {qrToken && (
                    <button
                      type="button"
                      disabled={isTicketQrDisabled}
                      onClick={() => {
                        if (isTicketQrDisabled) return
                        navigator.clipboard?.writeText(qrToken)
                        toast.success('Đã sao chép mã vé check-in!')
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        border: '1px solid #CBD5E1',
                        background: isTicketQrDisabled ? '#F1F5F9' : '#FFFFFF',
                        color: isTicketQrDisabled ? '#94A3B8' : '#15803D',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: isTicketQrDisabled ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>
                        {isTicketQrDisabled ? 'block' : 'content_copy'}
                      </span>
                      <span>{isTicketQrDisabled ? 'Đã khóa' : 'Sao chép'}</span>
                    </button>
                  )}
                </div>
                <div
                  style={{
                    fontFamily: 'monospace',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: isTicketQrDisabled ? '#94A3B8' : '#0F172A',
                    background: '#FFFFFF',
                    border: '1px dashed #CBD5E1',
                    borderRadius: '8px',
                    padding: '8px 10px',
                    lineHeight: 1.5,
                    wordBreak: 'break-all',
                    overflowWrap: 'anywhere',
                    filter: isTicketQrDisabled ? 'blur(4px)' : 'none',
                    userSelect: isTicketQrDisabled ? 'none' : 'text',
                  }}
                >
                  #{qrToken || '—'}
                </div>
              </div>

            </div>

            {/* Khung Tải ảnh vé QR về máy, Gửi mã cho bạn chơi, và HỦY ĐƠN VÀ HOÀN TIỀN (Image 2) */}
            <div className="sp-pass-qr-actions" style={{ flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, width: '100%' }}>
                <button
                  type="button"
                  className="sp-btn-action-primary"
                  style={{ flex: 1 }}
                  disabled={isTicketQrDisabled}
                  onClick={handleDownloadTicketQr}
                >
                  <span className="material-symbols-outlined">download</span>
                  <span>Tải ảnh vé QR</span>
                </button>

                <button
                  type="button"
                  className="sp-btn-action-secondary"
                  style={{ flex: 1, borderColor: '#16a34a', color: '#16a34a', background: '#f0fdf4' }}
                  disabled={isTicketQrDisabled}
                  onClick={handleSendCodeToFriends}
                >
                  <span className="material-symbols-outlined">share</span>
                  <span>Gửi cho bạn chơi</span>
                </button>
              </div>

              {/* Nút Hủy đơn & hoàn tiền (Image 2: POST /api/v1/bookings/{id}/cancel).
                  Gói định kỳ còn dưới 48h tới ca đầu tiên: khóa nút (BE trả 400). */}
              <button
                type="button"
                className="sp-btn-cancel-booking"
                style={{ width: '100%' }}
                disabled={isTicketQrDisabled || recurringCancelLocked}
                title={recurringCancelLocked ? RECURRING_CANCEL_LOCKED_TEXT : undefined}
                onClick={handleOpenCancelModal}
              >
                <span className="material-symbols-outlined">event_busy</span>
                <span>
                  {bookingStatus === 'CANCELLED'
                    ? 'Đơn đã được hủy'
                    : isTicketCheckedIn
                      ? 'Đơn đã check-in (Không thể hủy)'
                      : isTicketExpiredNoCheckIn
                        ? 'Đã quá giờ thi đấu (Không thể hủy)'
                        : recurringCancelLocked
                          ? RECURRING_CANCEL_LOCKED_TEXT
                          : 'Hủy đơn đặt sân & Hoàn Điểm'}
                </span>
              </button>
            </div>
          </div>

          {/* CỘT PHẢI: TOÀN BỘ THÔNG TIN NGƯỜI CHƠI VÀ SÂN ĐÃ ĐẶT */}
          <div className="sp-details-col">
            {/* Khối 1: Thông tin người chơi */}
            <div className="sp-info-card">
              <div className="sp-info-card-header">
                <div className="sp-info-header-title">
                  <span className="material-symbols-outlined">person</span>
                  <span>Thông Tin Người Chơi (Host)</span>
                </div>
                <span className="sp-badge-closed">ĐÃ XÁC MINH</span>
              </div>

              <div className="sp-pass-user-box">
                <div className="sp-pass-user-avatar">{initialsOf(currentUser?.name)}</div>
                <div className="sp-pass-user-info">
                  <p className="sp-pass-user-name">{currentUser?.name || 'Bạn'}</p>
                  <p className="sp-pass-user-sub">{[currentUser?.phone, currentUser?.email].filter(Boolean).join(' • ') || '—'}</p>
                </div>
              </div>

              <div className="sp-pass-user-stats">
                <div className="sp-pass-stat-pill">
                  <small>TRÌNH ĐỘ</small>
                  <strong>
                    {state.sport
                      ? eloText(standing.forSport(state.sport), SPORT_LABELS[state.sport] || String(state.sport))
                      : eloText(standing.best)}
                  </strong>
                </div>
                <div className="sp-pass-stat-pill">
                  <small>ĐIỂM FAIRPLAY</small>
                  <strong style={{ color: '#d97706' }}>⭐ {fairPlayScoreOf(standing.fairPlay) ?? '—'}/100</strong>
                </div>
                <div className="sp-pass-stat-pill">
                  <small>VAI TRÒ</small>
                  <strong>Chủ Nhóm Đặt Sân</strong>
                </div>
              </div>
            </div>

            {/* Khối 2: Thông tin chi tiết sân đã đặt */}
            <div className="sp-info-card">
              <div className="sp-info-card-header">
                <div className="sp-info-header-title">
                  <span className="material-symbols-outlined">stadium</span>
                  <span>Thông Tin Cụm Sân &amp; Lịch Đã Đặt</span>
                </div>
                <span className="sp-badge-default">ĐÃ THANH TOÁN</span>
              </div>

              <div className="sp-court-specs-grid">
                <div className="sp-spec-item sp-spec-full">
                  <small>CỤM SÂN THI ĐẤU</small>
                  <strong style={{ fontSize: 16 }}>{courtName}</strong>
                  <span style={{ fontSize: 12, color: '#6b7280' }}>{address}</span>
                </div>

                <div className="sp-spec-item">
                  <small>MÃ SÂN ({courtCount} SÂN) &amp; MẶT SÂN</small>
                  <strong>{subCourt}</strong>
                  <span style={{ fontSize: 11.5, color: '#16a34a', fontWeight: 600 }}>
                    {floorType} {courtCount > 1 ? `• ${courtCount} sân cùng giờ` : ''}
                  </span>
                </div>

                <div className="sp-spec-item">
                  <small>MÔN THỂ THAO</small>
                  <strong>Cầu Lông Tiêu Chuẩn BWF</strong>
                </div>

                <div className="sp-spec-item">
                  <small>KHUNG GIỜ THI ĐẤU</small>
                  <strong style={{ color: '#111827' }}>{slotTime} ({hours}H)</strong>
                  <span style={{ fontSize: 11.5, color: '#6b7280' }}>{displayBookingDate}</span>
                </div>

                <div className="sp-spec-item">
                  <small>PHƯƠNG THỨC THANH TOÁN</small>
                  <strong style={{ color: '#2f5d12' }}>
                    {paymentChannel === 'escrow'
                      ? 'Ví Escrow (Đã trừ thẳng vào ví)'
                      : 'Chuyển Khoản Ngân Hàng (VietQR)'}
                  </strong>
                </div>

                <div className="sp-spec-item sp-spec-full">
                  <small>GHI CHÚ CHO QUẢN LÝ SÂN</small>
                  <strong>{note || 'Không có ghi chú'}</strong>
                </div>

                <div className="sp-spec-item sp-spec-full" style={{ background: '#f0fdf4', borderColor: '#bbf7d0', padding: '14px 18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#166534' }}>
                      Tổng số Điểm đã thanh toán
                    </span>
                    <strong className="sp-spec-highlight" style={{ fontSize: '18px', fontWeight: 850, color: '#15803d' }}>
                      {formatVnd(payableAmount)}
                    </strong>
                  </div>
                </div>
              </div>
            </div>


            {/* Khối 3: Phản Hồi Xác Nhận Từ Máy Chủ (Server API Response) */}
            <div className="sp-info-card" style={{ display: 'none', border: '1.5px solid #86efac', background: '#f8fafc' }}>
              <div className="sp-info-card-header" style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: 10 }}>
                <div className="sp-info-header-title">
                  <span className="material-symbols-outlined" style={{ color: '#16a34a' }}>cloud_done</span>
                  <span style={{ fontWeight: 700, color: '#15803d' }}>Phản Hồi Xác Nhận Từ Máy Chủ (API Response)</span>
                </div>
                <span className="sp-badge-closed" style={{ background: '#dcfce7', color: '#15803d', border: '1px solid #86efac', fontWeight: 700 }}>
                  HTTP 201 CREATED
                </span>
              </div>

              <div style={{ padding: '14px 16px', fontSize: 13, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>Mã Đơn Đặt Sân (Booking ID):</span>
                  <strong style={{ fontFamily: 'monospace', color: '#0f172a', background: '#e2e8f0', padding: '3px 8px', borderRadius: 4, fontSize: 12 }}>
                    {[bookingResult, bookingResult?.id, bookingResult?.bookingId, bookingResult?.data?.id, bookingResult?.data?.bookingId].find((v) => typeof v === 'string' && v.trim()) || '—'}
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>Trạng Thái Đơn Hàng:</span>
                  <span style={{ fontWeight: 800, color: '#15803d', background: '#dcfce7', padding: '3px 8px', borderRadius: 4, fontSize: 12 }}>
                    {[bookingResult?.bookingStatus, bookingResult?.status, qrTicketData?.status].find((v) => typeof v === 'string' && v.trim()) || (bookingStatus === 'PENDING' ? 'PENDING (Chờ góp Điểm)' : 'PAID (Đã thanh toán)')}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>Mã Vé Check-in (QR Token):</span>
                  <strong style={{ fontFamily: 'monospace', color: '#166534', background: '#dcfce7', padding: '4px 8px', borderRadius: 4, fontSize: 12, wordBreak: 'break-all', overflowWrap: 'anywhere', maxWidth: '100%' }}>
                    #{qrToken}
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>Thời Điểm Xác Nhận:</span>
                  <span style={{ color: '#334155', fontSize: 12, fontWeight: 500 }}>
                    {bookingResult?.createdAt ? new Date(bookingResult.createdAt).toLocaleString('vi-VN') : new Date().toLocaleString('vi-VN')}
                  </span>
                </div>

                {/* Nút bấm xem JSON thô từ Server */}
                <div style={{ marginTop: 6, borderTop: '1px dashed #cbd5e1', paddingTop: 10 }}>
                  <button
                    type="button"
                    onClick={() => setShowRawResponse(prev => !prev)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      padding: '8px 12px',
                      background: showRawResponse ? '#e2e8f0' : '#ffffff',
                      border: '1px solid #cbd5e1',
                      borderRadius: 6,
                      cursor: 'pointer',
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#334155',
                      transition: 'all 0.2s',
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                      {showRawResponse ? 'expand_less' : 'data_object'}
                    </span>
                    <span>{showRawResponse ? 'Thu gọn dữ liệu JSON' : 'Xem Chi Tiết Dữ Liệu Phản Hồi (JSON Response)'}</span>
                  </button>

                  {showRawResponse && (
                    <pre
                      style={{
                        marginTop: 10,
                        padding: 12,
                        background: '#0f172a',
                        color: '#38bdf8',
                        borderRadius: 6,
                        fontSize: 11,
                        lineHeight: 1.5,
                        overflowX: 'auto',
                        maxHeight: 250,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-all',
                      }}
                    >
                      {JSON.stringify({
                        bookingResult: bookingResult || { status: 'PAID', note: 'Đặt sân hoàn tất thành công' },
                        qrTicketData: qrTicketData || { ticketCode: qrToken, status: 'PAID' },
                      }, null, 2)}
                    </pre>
                  )}
                </div>
              </div>
            </div>

            {/* Khung Đặt thêm sân khác và Xem ví Escrow - Dưới phần Thông tin cụm sân */}
            <div className="sp-pass-nav-actions">
              <button
                type="button"
                className="sp-btn-action-secondary"
                onClick={() => navigate('/court-finder')}
              >
                <span className="material-symbols-outlined">search</span>
                <span>Đặt thêm sân khác</span>
              </button>

              <button
                type="button"
                className="sp-btn-action-secondary"
                onClick={() => navigate('/wallet')}
              >
                <span className="material-symbols-outlined">account_balance_wallet</span>
                <span>Xem ví Escrow</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== CANCELLATION & REFUND MODAL (Image 2) ===================== */}
      {showCancelModal && (
        <div className="sp-modal-backdrop" onClick={() => !isCanceling && setShowCancelModal(false)}>
          <div className="sp-cancel-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="sp-cancel-head">
              <div className="sp-cancel-icon">
                <span className="material-symbols-outlined">event_busy</span>
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
                  Xác Nhận Hủy Đơn Đặt Sân
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
                  Áp dụng chính sách hoàn Điểm tự động theo quy định của SportNexus
                </p>
              </div>
            </div>

            {/* Chính sách hoàn Điểm 48 giờ (đơn thường; kèo LFG có chính sách riêng bên dưới) */}
            {!(state.isLfg || state.cardId) && (
            <div className={`sp-cancel-policy-card ${getHoursUntilMatch() >= 48 ? 'sp-policy-full' : 'sp-policy-zero'}`}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 4 }}>
                <span className="material-symbols-outlined">
                  {getHoursUntilMatch() >= 48 ? 'check_circle' : 'warning'}
                </span>
                <span>
                  {getHoursUntilMatch() >= 48
                    ? 'ĐỦ ĐIỀU KIỆN HOÀN 100% ĐIỂM'
                    : 'KHÔNG HOÀN ĐIỂM (0%)'}
                </span>
              </div>
              <div>
                {getHoursUntilMatch() >= 48 ? (
                  <>
                    Thời điểm hủy cách giờ chơi <strong>{getHoursUntilMatch().toFixed(1)} giờ</strong> (&ge; 48h).
                    Bạn sẽ nhận lại <strong>toàn bộ ({formatVnd(payableAmount)})</strong> vào Ví Escrow ngay sau khi hủy.
                  </>
                ) : (
                  <>
                    Thời điểm hủy cách giờ chơi chỉ <strong>{getHoursUntilMatch().toFixed(1)} giờ</strong> (&lt; 48h).
                    Theo quy định SportNexus, chỉ hoàn 100% Điểm khi hủy trước giờ thi đấu từ 48 giờ trở lên; hủy sau mốc này sẽ <strong>không được hoàn Điểm</strong>.
                  </>
                )}
              </div>
            </div>
            )}

            {/* Đơn gắn kèo LFG: hủy đơn = chủ kèo hủy kèo */}
            {(state.isLfg || state.cardId) && (
              <div style={{ padding: '10px 14px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, fontSize: 12, color: '#1e40af', lineHeight: 1.5 }}>
                ℹ️ <strong>Đơn gắn kèm kèo ghép LFG:</strong> hủy đơn sẽ hủy luôn kèo ghép.
                {` Người tham gia được hoàn 100% và nhận mã giảm ${LFG_POLICY.hostCancelVoucherPercent}%; tiền sân của bạn hoàn ${lfgRefundTier(getHoursUntilMatch())?.percent ?? 0}% (từ 7 ngày 100%, từ 3 ngày 80%, từ 48 giờ 50%, dưới 48 giờ 0%) và bạn bị trừ ${LFG_POLICY.hostCancelFairPlay} điểm Fair Play.`}
              </div>
            )}

            {/* Chọn lý do hủy từ API GET /api/v1/bookings/cancellation-reasons */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                Lý do hủy đơn:
              </label>
              <select
                className="sp-reason-select"
                value={selectedReasonCode}
                onChange={(e) => setSelectedReasonCode(Number(e.target.value))}
                disabled={isCanceling}
              >
                {cancellationReasons.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Nhập lý do khác nếu chọn mục 6 (Custom) */}
            {selectedReasonCode === 6 && (
              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                  Chi tiết lý do của bạn:
                </label>
                <textarea
                  className="sp-reason-textarea"
                  placeholder="Vui lòng nêu rõ lý do bạn muốn hủy đơn..."
                  value={customReasonText}
                  onChange={(e) => setCustomReasonText(e.target.value)}
                  disabled={isCanceling}
                />
              </div>
            )}

            {cancelError && (
              <div style={{ padding: '8px 12px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#dc2626', fontSize: 12 }}>
                ⚠️ {cancelError}
              </div>
            )}

            <div className="sp-cancel-actions">
              <button
                type="button"
                className="sp-btn-action-secondary"
                style={{ flex: 1, padding: '11px 16px', borderRadius: 10 }}
                onClick={() => setShowCancelModal(false)}
                disabled={isCanceling}
              >
                Giữ lại đơn
              </button>

              <button
                type="button"
                className="sp-btn-confirm-cancel"
                onClick={handleConfirmCancel}
                disabled={isCanceling}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                  {isCanceling ? 'sync' : 'event_busy'}
                </span>
                <span>{isCanceling ? 'Đang xử lý hủy...' : 'Xác Nhận Hủy Đơn'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== SUCCESS / NOTIFICATION MODAL ===================== */}
      {modalData && (
        <div className="sp-modal-backdrop" onClick={modalData.onClose}>
          <div className="sp-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-icon">
              <span className="material-symbols-outlined" style={{ fontSize: 36 }}>
                verified
              </span>
            </div>
            <h3 className="sp-modal-title">{modalData.title}</h3>
            <p className="sp-modal-desc">{modalData.desc}</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default SplitPayment
