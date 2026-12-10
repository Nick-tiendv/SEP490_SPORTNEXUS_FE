import { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import { toast } from 'sonner'
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { getFacilities, getFacilityById, getFacilityReviews, getFacilityCourtById } from '../../../api/player/facilityApi.js'
import { getCourtSlots, getFacilityAvailability } from '../../../api/player/bookingApi.js'
import { vnClock, vnDateKey } from '../../../utils/vnTime.js'
import FacilityShop from '../../Shop/FacilityShop.jsx'
import { getFacilityTournaments } from '../../../api/player/tournamentApi.js'
import { bulkDiscount, facilityDiscountPercent, isBulkPackage } from '../Recurring/recurringBooking.js'
import { BulkDiscountBanner, BulkDiscountNote } from '../Recurring/BulkDiscount.jsx'
import PricePeriodTag from '../Recurring/PricePeriodTag.jsx'
import { FACILITY_SUSPENDED_TEXT, SLOT_LOCKING_TEXT, isFacilitySuspended, isSlotLocking, isSlotOpen, normalizeCourtSlots } from '../Recurring/courtSlots.js'
import { watchFacilitySlots } from '../../../api/realtimeHub.js'
import { useRepeatBooking } from '../Recurring/useRepeatBooking.js'
import RepeatBookingPanel from '../Recurring/RepeatBookingPanel.jsx'
import { MAX_SLOTS_PER_BOOKING, tooManySlotsText } from '../slotLimit.js'
import { useCurrentUser } from '../../../hooks/useCurrentUser.js'
import { reviewPlayLine } from '../../../utils/facilityReview.js'

// Chu kỳ tải lại lưới ca ngầm để thấy ca vừa bị người khác đặt
const SLOT_REFRESH_MS = 20000

// Tạo danh sách 7 ngày từ hôm nay (định dạng YYYY-MM-DD cho backend)
function getNext7Days() {
  const days = []
  const today = new Date()
  for (let i = 0; i < 7; i++) {
    const d = new Date(today)
    d.setDate(today.getDate() + i)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const dateStr = `${year}-${month}-${day}`
    const dayOfWeek = i === 0 ? 'Hôm nay' : i === 1 ? 'Ngày mai' : d.getDay() === 0 ? 'Chủ Nhật' : `Thứ ${d.getDay() + 1}`
    days.push({
      dateStr,
      dayNum: d.getDate(),
      monthNum: d.getMonth() + 1,
      dayOfWeek,
      label: `${day}/${month}`,
    })
  }
  return days
}

// "1 tiếng", "1,5 tiếng", "90 phút"…
const formatDuration = (hours) => (Number.isInteger(hours) ? `${hours} tiếng` : hours > 1 ? `${String(hours).replace('.', ',')} tiếng` : `${Math.round(hours * 60)} phút`)

function CourtDetails() {
  const navigate = useNavigate()
  const location = useLocation()
  const currentUser = useCurrentUser()
  const [searchParams] = useSearchParams()

  const dateList = useMemo(() => getNext7Days(), [])
  const [selectedDateStr, setSelectedDateStr] = useState(() => dateList[0]?.dateStr || '')

  // Bước 1: Thông tin Cụm sân
  const [facility, setFacility] = useState(() => location.state?.facility || null)
  const [, setFacilityLoading] = useState(!facility)

  // Sân con đang chọn để xem lịch
  const [selectedCourtId, setSelectedCourtId] = useState(null)

  // Dữ liệu lưới ca của sân con từ API GET /api/v1/courts/{courtId}/slots
  const [courtSlots, setCourtSlots] = useState([])
  const [facilityAvailability, setFacilityAvailability] = useState(null)
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [slotsError, setSlotsError] = useState(null)

  // Danh sách các ca thi đấu đã chọn để đặt: Array of slot objects
  const [selectedSlots, setSelectedSlots] = useState([])

  // Tải chi tiết Cụm sân thể thao từ API (Bước 1: GET /api/v1/facilities/{id})
  useEffect(() => {
    let isMounted = true
    async function loadFacility() {
      const paramId = searchParams.get('id') || searchParams.get('facilityId') || facility?.id
      try {
        setFacilityLoading(true)
        if (paramId) {
          const detail = await getFacilityById(paramId)
          if (isMounted && detail) {
            setFacility(detail)
            return
          }
        }
        if (!facility) {
          const list = await getFacilities()
          if (isMounted && Array.isArray(list) && list.length > 0) {
            setFacility(list[0])
          }
        }
      } catch (err) {
        console.warn('Lỗi khi tải chi tiết Cụm sân:', err)
      } finally {
        if (isMounted) setFacilityLoading(false)
      }
    }
    loadFacility()
    return () => { isMounted = false }
    // Chỉ tải lại khi URL đổi; facility hiện tại chỉ dùng làm giá trị dự phòng
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  // Danh sách sân con từ facility.courts
  const courtsList = useMemo(() => {
    if (Array.isArray(facility?.courts) && facility.courts.length > 0) {
      return facility.courts.map((c) => ({
        id: c.id,
        name: c.name,
        sportName: c.categoryName,
        status: c.status,
        defaultPrice: Number(c.defaultPrice) || 0,
        isBookable: c.status === 'ACTIVE',
      }))
    }
    return []
  }, [facility])

  // Sân con hiện đang được xem (ưu tiên sân ACTIVE)
  const activeCourt = useMemo(() => {
    return (
      courtsList.find((c) => c.id === selectedCourtId) ||
      courtsList.find((c) => c.status === 'ACTIVE') ||
      courtsList[0] ||
      null
    )
  }, [courtsList, selectedCourtId])

  // Ca đang chọn (ref) để đối chiếu với lưới mới tải về mà không phụ thuộc closure cũ
  const selectedSlotsRef = useRef(selectedSlots)
  useEffect(() => { selectedSlotsRef.current = selectedSlots }, [selectedSlots])

  // Bỏ khỏi lựa chọn các ca của sân / ngày vừa tải mà không còn trống (người khác vừa đặt, sân bảo trì…)
  // byMe: sự kiện realtime do chính mình gây ra (giữ chỗ / đặt ở tab hoặc thiết bị khác)
  const dropTakenSelections = useCallback((courtId, dateStr, freshSlots, byMe = false) => {
    const freshById = new Map(freshSlots.map((s) => [s.id, s]))
    const taken = selectedSlotsRef.current.filter((s) => {
      if (s.courtId !== courtId || vnDateKey(s.startTime) !== dateStr) return false
      const fresh = freshById.get(s.id)
      return !fresh || !isSlotOpen(fresh)
    })
    if (taken.length === 0) return 0
    const takenIds = new Set(taken.map((s) => s.id))
    setSelectedSlots((prev) => prev.filter((s) => !takenIds.has(s.id)))
    const labels = taken.map((s) => `${s.formattedStart} - ${s.formattedEnd} (${s.courtName})`).join(', ')
    toast.warning(byMe
      ? `Ca ${labels} vừa được chính bạn giữ chỗ / đặt ở tab hoặc thiết bị khác, đã bỏ khỏi lựa chọn ở đây.`
      : `Ca ${labels} vừa có người đặt hoặc không còn trống, đã bỏ khỏi lựa chọn của bạn.`)
    return taken.length
  }, [])

  // GỌI API GET /api/v1/courts/{courtId}/slots?date=YYYY-MM-DD
  // Không tự chọn ca: người dùng tự chọn giờ. silent = tải lại ngầm (realtime), không hiện vòng xoay.
  const [slotsCheckedAt, setSlotsCheckedAt] = useState(null)
  const activeCourtId = activeCourt?.id
  const activeCourtPrice = activeCourt?.defaultPrice || 0
  const latestSlotsKey = useRef('') // sân|ngày đang xem, để bỏ kết quả trả về muộn của sân / ngày cũ
  const loadSlots = useCallback(async ({ silent = false, byMe = false } = {}) => {
    if (!activeCourtId) return
    const courtId = activeCourtId
    const dateStr = selectedDateStr
    const requestKey = `${courtId}|${dateStr}`
    latestSlotsKey.current = requestKey
    try {
      if (!silent) {
        setSlotsLoading(true)
        setSlotsError(null)
      }
      const slotsData = await getCourtSlots(courtId, dateStr)
      if (latestSlotsKey.current !== requestKey) return
      const slots = normalizeCourtSlots(Array.isArray(slotsData) ? slotsData : [], activeCourtPrice)
      setCourtSlots(slots)
      setSlotsError(null)
      setSlotsCheckedAt(new Date())
      dropTakenSelections(courtId, dateStr, slots, byMe)
    } catch (err) {
      console.warn(`[CourtDetails] Lỗi khi tải lưới ca sân ${courtId}:`, err)
      // Lỗi khi tải ngầm thì giữ lưới đang có, lần sau thử lại
      if (!silent && latestSlotsKey.current === requestKey) setSlotsError('Không thể tải lưới ca của sân con này. Vui lòng thử lại.')
    } finally {
      if (!silent && latestSlotsKey.current === requestKey) setSlotsLoading(false)
    }
  }, [activeCourtId, activeCourtPrice, selectedDateStr, dropTakenSelections])

  // Tải khi đổi sân / ngày (chạy sau microtask để không setState đồng bộ trong effect)
  useEffect(() => {
    Promise.resolve().then(() => loadSlots())
  }, [loadSlots])

  // Lấy tổng quan ca trống của toàn cụm sân theo ngày: GET /api/v1/facilities/{id}/availability
  const facilityIdForAvail = facility?.id
  useEffect(() => {
    if (!facilityIdForAvail || !selectedDateStr) return undefined
    let cancelled = false
    getFacilityAvailability(facilityIdForAvail, selectedDateStr)
      .then((data) => { if (!cancelled && data) setFacilityAvailability(data) })
      .catch(() => { if (!cancelled) setFacilityAvailability(null) })
    return () => { cancelled = true }
  }, [facilityIdForAvail, selectedDateStr])

  const availabilityByCourtId = useMemo(() => {
    const map = new Map()
    for (const item of facilityAvailability?.courts || []) {
      if (item?.courtId) map.set(String(item.courtId), item)
    }
    return map
  }, [facilityAvailability])

  // Realtime: tải lại ngầm mỗi 20 giây khi tab đang mở, và ngay khi quay lại tab
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === 'visible') loadSlots({ silent: true }) }
    const timer = setInterval(refresh, SLOT_REFRESH_MS)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [loadSlots])

  // SignalR courtSlotsChanged (đặt, giữ chỗ, nhả chỗ, hết hạn giữ chỗ…): tải lại lưới ca ngay
  // byUserId là chính mình (giữ chỗ / đặt ở tab khác) thì báo khác với người khác đặt
  const watchedFacilityId = facility?.id
  const currentUserId = currentUser?.id
  useEffect(() => {
    if (!watchedFacilityId) return undefined
    return watchFacilitySlots(watchedFacilityId, {
      onChange: (event) => {
        if (!Array.isArray(event?.dates) || event.dates.includes(selectedDateStr)) {
          const byMe = event?.byUserId != null && String(event.byUserId) === String(currentUserId)
          loadSlots({ silent: true, byMe })
        }
      },
      onReconnected: () => loadSlots({ silent: true }),
    })
  }, [watchedFacilityId, selectedDateStr, loadSlots, currentUserId])

  // Format giờ từ ISO string "2026-10-19T06:00:00+07:00" -> "06:00"

  // Giải đấu tổ chức tại cơ sở: GET /api/v1/facilities/{facilityId}/tournaments
  const [facilityTournaments, setFacilityTournaments] = useState([])
  useEffect(() => {
    if (!facility?.id) return undefined
    let cancelled = false
    getFacilityTournaments(facility.id)
      .then((list) => !cancelled && setFacilityTournaments(list))
      .catch(() => {})
    return () => { cancelled = true }
  }, [facility?.id])

  // Đánh giá sân từ GET /api/v1/facilities/{facilityId}/reviews
  const [reviewsList, setReviewsList] = useState([])
  const [reviewsLoading, setReviewsLoading] = useState(false)
  const [reviewRatingFilter, setReviewRatingFilter] = useState(0)

  useEffect(() => {
    let isMounted = true
    async function loadReviews() {
      if (!facility?.id) return
      setReviewsLoading(true)
      try {
        const params = { pageSize: 10 }
        if (reviewRatingFilter > 0) params.rating = reviewRatingFilter
        const res = await getFacilityReviews(facility.id, params)
        const items = res?.items || (Array.isArray(res) ? res : [])
        if (isMounted) setReviewsList(items)
      } catch (e) {
        console.warn('CourtDetails: Lỗi tải reviews:', e)
      } finally {
        if (isMounted) setReviewsLoading(false)
      }
    }
    loadReviews()
    return () => { isMounted = false }
  }, [facility?.id, reviewRatingFilter])

  // Chi tiết sân con từ GET /api/v1/facilities/{facilityId}/courts/{courtId}
  const [activeCourtDetail, setActiveCourtDetail] = useState(null)

  useEffect(() => {
    let isMounted = true
    async function loadCourtDetail() {
      if (!facility?.id || !activeCourt?.id) return
      try {
        const detail = await getFacilityCourtById(facility.id, activeCourt.id)
        if (isMounted && detail) setActiveCourtDetail(detail)
      } catch (e) {
        console.warn('CourtDetails: Lỗi tải chi tiết sân con:', e)
      }
    }
    loadCourtDetail()
    return () => { isMounted = false }
  }, [facility?.id, activeCourt?.id])

  const formatTimeSlot = vnClock

  // Kiểm tra ca thi đấu có khả dụng hay không (case-insensitive)
  const isSlotAvailable = (slot) => {
    if (!slot) return false
    const norm = String(slot.status || '').toLowerCase()
    return norm === 'available' && slot.isBookable !== false && !slot.isPast
  }

  // Toggle chọn một ca thi đấu (Chỉ ca trạng thái Available mới đặt được)
  // Một lần đặt được nhiều sân con / nhiều ca nhưng phải cùng môn (BE chặn khác môn): chọn ca sân khác môn thì bỏ các ca đã chọn
  const otherSport = (prev, sportName) => prev.length > 0 && prev[0].sportName !== sportName
  const warnOtherSport = () => toast.info('Một lần đặt chỉ gồm các sân cùng môn. Đã bỏ các ca môn khác, sân môn khác vui lòng đặt riêng.')

  const handleToggleSlot = (slot, court) => {
    if (isFacilitySuspended(facility)) {
      toast.info(FACILITY_SUSPENDED_TEXT)
      return
    }
    if (!isSlotAvailable(slot)) {
      return
    }

    const adding = !selectedSlots.some((s) => s.id === slot.id)
    if (adding && !otherSport(selectedSlots, court.sportName) && selectedSlots.length >= MAX_SLOTS_PER_BOOKING) {
      toast.warning(tooManySlotsText(selectedSlots.length + 1))
      return
    }
    if (otherSport(selectedSlots, court.sportName)) warnOtherSport()
    setSelectedSlots((prev) => {
      const exists = prev.some((s) => s.id === slot.id)
      if (exists) {
        return prev.filter((s) => s.id !== slot.id)
      } else {
        return [
          ...(otherSport(prev, court.sportName) ? [] : prev),
          {
            ...slot,
            courtName: court.name,
            courtId: court.id,
            sportName: court.sportName,
            formattedStart: formatTimeSlot(slot.startTime),
            formattedEnd: formatTimeSlot(slot.endTime),
          },
        ]
      }
    })
  }

  // Chọn toàn bộ các ca trống còn lại trên sân hiện tại
  const handleSelectAllCourtAvailableSlots = () => {
    if (!activeCourt) return
    const avail = courtSlots.filter(isSlotAvailable)
    if (avail.length === 0) return
    const keptNow = otherSport(selectedSlots, activeCourt.sportName) ? [] : selectedSlots
    const total = keptNow.length + avail.filter((s) => !keptNow.some((p) => p.id === s.id)).length
    if (total > MAX_SLOTS_PER_BOOKING) {
      toast.warning(tooManySlotsText(total))
      return
    }

    if (otherSport(selectedSlots, activeCourt.sportName)) warnOtherSport()
    setSelectedSlots((prev) => {
      const kept = otherSport(prev, activeCourt.sportName) ? [] : prev
      const newItems = avail
        .filter((s) => !kept.some((p) => p.id === s.id))
        .map((slot) => ({
          ...slot,
          courtName: activeCourt.name,
          courtId: activeCourt.id,
          sportName: activeCourt.sportName,
          formattedStart: formatTimeSlot(slot.startTime),
          formattedEnd: formatTimeSlot(slot.endTime),
        }))
      return [...kept, ...newItems]
    })
  }

  // Xóa toàn bộ lựa chọn ca
  const handleClearSelectedSlots = () => {
    setSelectedSlots([])
  }

  // Tính toán payload đặt sân: courtSlotId + numberOfSlots (Cách 1) hoặc courtSlotIds (Cách 2)
  const bookingPayloadConfig = useMemo(() => {
    if (selectedSlots.length === 0) {
      return { courtSlotId: null, numberOfSlots: 0, courtSlotIds: [], isConsecutive: false }
    }

    // Lấy danh sách ca gốc đã chọn
    const allRawSlots = selectedSlots.flatMap((s) => s.rawSlots || [s])
    const sorted = [...allRawSlots].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    )

    // Kiểm tra xem tất cả có thuộc cùng 1 sân con và liên tiếp nhau không
    const sameCourt = selectedSlots.every((s) => s.courtId === selectedSlots[0].courtId)
    let isConsecutive = sameCourt && sorted.length <= 24

    if (isConsecutive && sorted.length > 1) {
      for (let i = 0; i < sorted.length - 1; i++) {
        const currentEnd = new Date(sorted[i].endTime).getTime()
        const nextStart = new Date(sorted[i + 1].startTime).getTime()
        if (currentEnd !== nextStart) {
          isConsecutive = false
          break
        }
      }
    }

    const firstId = sorted[0].id
    const allIds = sorted.map((s) => s.id)

    // numberOfSlots = tổng số ca 1 tiếng đã chọn (Cách 1: số ca liên tiếp). Ca rời nhau đi theo Cách 2,
    // SplitPayment gửi courtSlotIds kèm numberOfSlots = 1 để BE không đặt thêm ca liền sau mỗi ca.
    return {
      courtSlotId: firstId,
      numberOfSlots: sorted.length,
      courtSlotIds: allIds,
      isConsecutive,
    }
  }, [selectedSlots])

  // Tổng tiền hiển thị tạm tính (server tự tính lại khi gọi Bước 3)
  const totalAmountVnd = useMemo(() => {
    return selectedSlots.reduce((sum, slot) => sum + (Number(slot.price) || 0), 0)
  }, [selectedSlots])

  // ---------- Đặt định kỳ: lặp lại các ca đã chọn vào các thứ đã chọn trong N tuần ----------
  // Chỉ lặp lại khi các ca đang chọn cùng một ngày (ngày gốc). Mặc định lặp đúng thứ của ngày gốc.
  const repeatBaseDate =
    selectedSlots.length > 0 && selectedSlots.every((s) => vnDateKey(s.startTime) === vnDateKey(selectedSlots[0].startTime))
      ? vnDateKey(selectedSlots[0].startTime)
      : null
  const repeat = useRepeatBooking(
    selectedSlots.map((s) => ({
      courtId: s.courtId,
      courtName: s.courtName,
      sportName: s.sportName,
      start: s.formattedStart,
      end: s.formattedEnd,
      price: courtsList.find((c) => c.id === s.courtId)?.defaultPrice || 0,
    })),
    repeatBaseDate,
  )
  const repeatSlots = repeat.slots
  const orderSlotCount = selectedSlots.length + repeatSlots.length
  const orderTotal = totalAmountVnd + repeatSlots.reduce((sum, slot) => sum + (Number(slot.price) || 0), 0)
  // Gói định kỳ (luật BE): cùng ca, cùng sân, cùng thứ, đặt liên tiếp từ 4 tuần → giảm giá (nếu cơ sở bật) + không chia tiền
  const orderIsPackage = isBulkPackage([...selectedSlots, ...repeatSlots])
  const discountPercent = facilityDiscountPercent(facility)
  const orderDiscount = bulkDiscount(orderTotal, orderIsPackage, discountPercent)
  // Tên các sân con được chọn
  const uniqueCourtNames = useMemo(() => {
    return Array.from(new Set(selectedSlots.map((s) => s.courtName)))
  }, [selectedSlots])

  // Ảnh đại diện cụm sân
  const heroImage =
    facility?.imageItems?.find((img) => img.isThumbnail)?.url ||
    facility?.images?.[0] ||
    '/sports-bg.jpg'

  // Chuyển sang Bước 3 & Bước 4 tại SplitPayment
  // Trước khi sang thanh toán: tải lại lưới ca của từng sân / ngày đã chọn và bỏ ca không còn trống.
  // Trả true nếu mọi ca vẫn còn trống.
  const verifySelectionStillOpen = async () => {
    const groups = new Map()
    for (const s of selectedSlotsRef.current) {
      const key = `${s.courtId}|${vnDateKey(s.startTime)}`
      if (!groups.has(key)) groups.set(key, { courtId: s.courtId, dateStr: vnDateKey(s.startTime) })
    }
    let dropped = 0
    for (const { courtId, dateStr } of groups.values()) {
      const price = courtsList.find((c) => c.id === courtId)?.defaultPrice || 0
      const raw = await getCourtSlots(courtId, dateStr)
      const fresh = normalizeCourtSlots(Array.isArray(raw) ? raw : [], price)
      if (courtId === activeCourt?.id && dateStr === selectedDateStr) setCourtSlots(fresh)
      dropped += dropTakenSelections(courtId, dateStr, fresh)
    }
    return dropped === 0
  }

  const [checkingOut, setCheckingOut] = useState(false)
  const handleCheckout = async () => {
    if (checkingOut) return
    if (selectedSlots.length === 0) {
      toast.warning('Vui lòng chọn ít nhất 1 ca sân còn trống trước khi tiếp tục!')
      return
    }

    const GUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    const validSlots = selectedSlots.filter((s) => GUID_REGEX.test(s.id))
    if (validSlots.length === 0) {
      toast.error('Ca sân được chọn không có mã định danh (GUID) hợp lệ từ máy chủ. Vui lòng chọn ca sân trong danh sách ca trống!')
      return
    }

    if (repeat.enabled) {
      if (!repeat.baseDate) {
        toast.warning('Chỉ đặt lặp lại được khi các ca đã chọn cùng một ngày.')
        return
      }
      if (!repeat.ready) {
        toast.warning(repeat.loading ? 'Đang kiểm tra lịch các tuần tiếp theo, vui lòng chờ.' : 'Có buổi lặp lại không đặt được. Vui lòng đổi giờ hoặc bỏ bớt thứ / số tuần.')
        return
      }
    }

    setCheckingOut(true)
    try {
      if (!(await verifySelectionStillOpen())) return // đã báo ca bị bỏ, để người dùng chọn lại
    } catch (err) {
      toast.error(err?.message || 'Không kiểm tra được tình trạng ca sân. Vui lòng thử lại.')
      return
    } finally {
      setCheckingOut(false)
    }

    const primarySport = activeCourt?.sportName?.toLowerCase().includes('pickleball')
      ? 'pickleball'
      : activeCourt?.sportName?.toLowerCase().includes('bóng đá')
      ? 'football'
      : activeCourt?.sportName?.toLowerCase().includes('tennis')
      ? 'tennis'
      : 'badminton'

    const timeSummary = selectedSlots
      .map((s) => `${s.formattedStart} - ${s.formattedEnd}`)
      .join(', ')

    const firstId = bookingPayloadConfig.courtSlotId || validSlots[0]?.id
    const baseIds =
      Array.isArray(bookingPayloadConfig.courtSlotIds) && bookingPayloadConfig.courtSlotIds.length > 0
        ? bookingPayloadConfig.courtSlotIds.filter((id) => GUID_REGEX.test(id))
        : validSlots.map((s) => s.id)
    // Đặt định kỳ: gửi thêm ca của các ngày lặp lại (BE nhận courtSlotIds nhiều ngày, lỗi 1 ca thì hủy cả đơn)
    const allIds = [...baseIds, ...repeatSlots.map((s) => s.id).filter((id) => GUID_REGEX.test(id))]
    const recurring = repeat.recurring
    if (allIds.length > MAX_SLOTS_PER_BOOKING) {
      toast.warning(tooManySlotsText(allIds.length))
      return
    }

    // Lưu cache để SplitPayment không bao giờ bị thiếu ID
    try {
      if (firstId) localStorage.setItem('sportnexus_selected_slot_id', firstId)
      if (allIds && allIds.length > 0) localStorage.setItem('sportnexus_selected_slot_ids', JSON.stringify(allIds))
    } catch {
      // Bỏ qua lỗi quota storage nếu có
    }

    navigate('/split-payment', {
      state: {
        facilityId: facility?.id,
        courtId: activeCourt?.id,
        court: facility?.name || '',
        address: facility?.address || '',
        subCourt: uniqueCourtNames.join(', ') || activeCourt?.name || '',
        subCourts: uniqueCourtNames,
        courtCount: uniqueCourtNames.length || courtsList.length || 0,
        subCourtDesc: [
          facility?.openTime && facility?.closeTime
            ? `${facility.openTime.slice(0, 5)} - ${facility.closeTime.slice(0, 5)}`
            : null,
          facility?.description || null,
        ]
          .filter(Boolean)
          .join(' • '),
        image: heroImage,
        sport: primarySport,
        date: selectedDateStr,
        slot: timeSummary,
        slotCount: orderSlotCount,
        hours: [...selectedSlots, ...repeatSlots].reduce((sum, s) => sum + (s.durationHours || 1), 0),
        total: orderTotal,
        // Giảm giá đặt gói: trang thanh toán tự trừ % khi cơ sở bật và đơn đủ số ca
        bulkDiscountPercent: discountPercent,
        bulkPackage: orderIsPackage,
        recurring,
        unitPrice: activeCourt?.defaultPrice || totalAmountVnd,
        // Dữ liệu Bước 3: Đảm bảo luôn có ít nhất 1 ca sân
        courtSlotId: firstId,
        numberOfSlots: recurring ? allIds.length : bookingPayloadConfig.numberOfSlots || allIds.length || 2,
        courtSlotIds: allIds,
        isConsecutive: recurring ? false : bookingPayloadConfig.isConsecutive,
        selectedSlots: [...selectedSlots, ...repeatSlots].flatMap((s) => s.rawSlots || [s]),
      },
    })
  }

  return (
    <div className="flex flex-col w-full relative">
      {/* Hero Header Cụm Sân (Bước 1) */}
      <section className="relative w-full overflow-hidden bg-surface-container-lowest">
        <div className="absolute -top-32 left-1/4 w-96 h-96 bg-primary-container/10 blur-[130px] pointer-events-none rounded-full"></div>
        <div className="relative w-full rounded-2xl overflow-hidden min-h-[380px] lg:min-h-[420px] flex flex-col justify-end">
          <div
            className="absolute inset-0 w-full h-full bg-cover bg-center transition-transform duration-700 hover:scale-105"
            style={{
              backgroundImage: `url('${heroImage}')`,
            }}
          ></div>
          <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-surface-container-lowest/80 to-transparent"></div>

          <div className="relative z-10 p-space-lg lg:p-space-xl flex flex-col justify-between gap-space-lg mt-32">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-lg">
              <div className="flex flex-col gap-space-xs max-w-2xl">
                <div className="flex items-center gap-space-xs flex-wrap">
                  <span className="font-label-sm text-label-sm uppercase tracking-widest text-primary font-bold">
                    Cụm Sân Thể Thao Đạt Chuẩn
                  </span>
                  <span className="text-on-surface-variant text-label-sm">•</span>
                  <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                    {facility?.address || 'Chưa cập nhật địa chỉ'}
                  </span>
                  {facility?.openTime && (
                    <>
                      <span className="text-on-surface-variant text-label-sm">•</span>
                      <span className="font-label-sm text-label-sm text-emerald-400 font-semibold">
                        Mở cửa: {facility.openTime.slice(0, 5)} - {facility.closeTime?.slice(0, 5)}
                      </span>
                    </>
                  )}
                </div>
                <h1 className="font-display-lg text-display-lg text-on-surface tracking-tight leading-none">
                  {facility?.name || 'Cụm sân thể thao'}
                </h1>
                <p className="font-headline-sm text-headline-sm text-on-surface-variant font-medium flex items-center gap-space-xs">
                  <span className="text-primary font-bold">
                    {courtsList.length} sân con trong cụm
                  </span>
                  {facility?.description && (
                    <>
                      <span className="text-primary">•</span> {facility.description}
                    </>
                  )}
                </p>

                {/* Badges & Amenities */}
                <div className="flex flex-wrap items-center gap-space-sm pt-space-xs">
                  <div className="flex items-center gap-1.5 px-space-md py-space-xs rounded-lg bg-surface-container-high/95 backdrop-blur-md shadow-md">
                    <span className="material-symbols-outlined text-primary-container text-[18px]">star</span>
                    <span className="font-headline-sm text-headline-sm font-bold text-on-surface leading-none">
                      {facility?.averageRating > 0 ? Number(facility.averageRating).toFixed(1) : '—'}
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant font-medium">
                      {facility?.reviewCount > 0 ? `(${facility.reviewCount} đánh giá)` : '(Chưa có đánh giá)'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 px-space-md py-space-xs rounded-lg bg-surface-container-high/95 backdrop-blur-md shadow-md">
                    <span className="material-symbols-outlined text-emerald-400 text-[18px]">check_circle</span>
                    <span className="font-label-sm text-label-sm text-on-surface font-semibold">
                      Live API Cụm Sân
                    </span>
                  </div>

                  {facility?.phone && (
                    <div className="flex items-center gap-1.5 px-space-md py-space-xs rounded-lg bg-surface-container-high/95 backdrop-blur-md shadow-md">
                      <span className="material-symbols-outlined text-cyan-400 text-[18px]">call</span>
                      <span className="font-label-sm text-label-sm text-on-surface font-semibold">
                        {facility.phone}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-space-sm">
                <button
                  type="button"
                  onClick={() => navigate('/court-finder')}
                  className="px-4 py-2.5 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md text-label-md font-semibold flex items-center gap-2 transition-all border border-outline-variant/20 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                  Đổi cụm sân khác
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="py-space-xl grid grid-cols-1 lg:grid-cols-12 gap-space-xl">
        {/* Left Column: Calendar Date + Availability Matrix (Bước 2: GET /api/v1/courts/{courtId}/slots) */}
        <div className="lg:col-span-8 flex flex-col gap-space-xl">
          {/* BƯỚC 2: CHỌN NGÀY THI ĐẤU */}
          <div className="flex flex-col gap-space-md p-space-lg rounded-2xl bg-surface-container-low shadow-xl border border-outline-variant/15">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">calendar_month</span>
                  Bước 2: Chọn Ngày Để Lấy Lưới Ca Sân Con
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                  Xem và chọn ngày để kiểm tra lịch ca trống trực tiếp
                </p>
              </div>
              <span className="font-label-sm text-label-sm px-3 py-1 rounded-full bg-primary/10 text-primary font-bold border border-primary/20">
                {courtSlots.length > 0 ? `${courtSlots.filter(s => s.status === 'Available' && s.isBookable && !s.isPast).length} ca trống` : 'Đang tải lưới ca'}
              </span>
            </div>

            {/* Thanh chọn 7 ngày kế tiếp */}
            <div className="grid grid-cols-3 sm:grid-cols-7 gap-space-xs pt-space-xs">
              {dateList.map((item) => {
                const isSelected = item.dateStr === selectedDateStr
                return (
                  <button
                    key={item.dateStr}
                    type="button"
                    onClick={() => setSelectedDateStr(item.dateStr)}
                    className={`flex flex-col items-center py-space-md px-space-xs rounded-xl transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-surface-container-highest shadow-[0_0_20px_rgba(0,229,255,0.35)] ring-2 ring-primary/60 scale-[1.02]'
                        : 'bg-surface-container hover:bg-surface-container-high'
                    }`}
                  >
                    <span
                      className={`font-label-sm text-label-sm uppercase font-semibold ${
                        isSelected ? 'text-primary' : 'text-on-surface-variant'
                      }`}
                    >
                      {item.dayOfWeek}
                    </span>
                    <span
                      className={`font-headline-md text-headline-md font-bold mt-1 ${
                        isSelected ? 'text-primary' : 'text-on-surface'
                      }`}
                    >
                      {item.dayNum}
                    </span>
                    <span className="font-label-sm text-xs text-on-surface-variant mt-0.5">
                      Th{item.monthNum}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* BƯỚC 1 & 2: DANH SÁCH SÂN CON TRONG CỤM SÂN */}
          <div className="flex flex-col gap-space-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
              <div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">stadium</span>
                  Chọn Sân Con Trong Cụm ({courtsList.length} sân)
                  {facilityAvailability?.availableSlots != null && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                      Còn {facilityAvailability.availableSlots} ca trống
                    </span>
                  )}
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Chọn sân đấu bạn muốn đặt để xem danh sách ca tương ứng
                </p>
              </div>

              {selectedSlots.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSelectedSlots}
                  className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-red-400 font-label-sm text-label-sm font-semibold flex items-center gap-1 transition-all self-start sm:self-auto cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
                  Xóa ca đã chọn ({selectedSlots.length})
                </button>
              )}
            </div>

            {/* Tabs danh sách sân con */}
            <div className="flex items-center gap-space-sm overflow-x-auto pb-2 scrollbar-none">
              {courtsList.map((court) => {
                const isCurrentCourt = court.id === activeCourt?.id
                const countSelectedInThisCourt = selectedSlots.filter((s) => s.courtId === court.id).length
                const courtAvail = availabilityByCourtId.get(String(court.id))
                return (
                  <button
                    key={court.id}
                    type="button"
                    onClick={() => setSelectedCourtId(court.id)}
                    className={`px-4 py-3 rounded-xl flex items-center gap-3 transition-all shrink-0 cursor-pointer ${
                      isCurrentCourt
                        ? 'bg-surface-container-highest border-2 border-primary shadow-[0_0_20px_rgba(0,229,255,0.3)]'
                        : 'bg-surface-container-low hover:bg-surface-container border border-outline-variant/15'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm ${
                        isCurrentCourt ? 'bg-primary text-surface-container-lowest' : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">sports_tennis</span>
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="font-label-lg text-label-lg font-bold text-on-surface flex items-center gap-1.5">
                        {court.name}
                        {countSelectedInThisCourt > 0 && (
                          <span className="w-5 h-5 rounded-full bg-secondary-container text-surface-container-lowest text-xs flex items-center justify-center font-bold">
                            {countSelectedInThisCourt}
                          </span>
                        )}
                      </span>
                      <span className="font-label-sm text-label-sm text-on-surface-variant">
                        {court.sportName} • {court.status === 'ACTIVE' ? 'Hoạt động' : 'Tạm ngưng'}
                        {courtAvail?.availableSlots != null ? ` • ${courtAvail.availableSlots} ca trống` : ''}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* BƯỚC 2: BẢNG LƯỚI CA CỦA SÂN CON (GET /api/v1/courts/{courtId}/slots) */}
          <div className="flex flex-col gap-space-md p-space-lg rounded-2xl bg-surface-container-low shadow-xl border border-outline-variant/15">
            <BulkDiscountBanner percent={discountPercent} />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">schedule</span>
                    Lưới Ca Sân: {activeCourt?.name || 'Sân con'} (Ngày {selectedDateStr})
                  </h3>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                  <span className="text-secondary-container font-semibold">Chỉ ca trạng thái Available mới đặt được</span> • Độ dài mỗi ca theo cài đặt của chủ sân, chọn nhiều ca liền nhau để chơi lâu hơn
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAllCourtAvailableSlots}
                  className="px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-primary font-label-sm text-label-sm font-bold flex items-center gap-1 transition-all border border-primary/20 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">select_all</span>
                  Chọn tất cả ca trống sân này
                </button>
              </div>
            </div>

            {/* Legend hướng dẫn trạng thái */}
            <div className="flex items-center gap-space-md flex-wrap py-2 px-space-md rounded-xl bg-surface-container text-label-sm text-on-surface-variant">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-emerald-400"></span>
                <span>Available (Có thể đặt)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-secondary-container"></span>
                <span>Đang chọn</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-red-400/60"></span>
                <span>Booked / Maintenance</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-slate-500/60"></span>
                <span>Đã qua giờ (isPast)</span>
              </div>
            </div>

            {/* Realtime: lưới ca tự làm mới; ca đang chọn bị người khác đặt sẽ tự bỏ chọn */}
            {slotsCheckedAt && !slotsLoading && (
              <div className="flex items-center gap-1.5 text-[12px] text-on-surface-variant">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>
                  Tự cập nhật tình trạng ca mỗi {SLOT_REFRESH_MS / 1000} giây · lần cuối lúc{' '}
                  {slotsCheckedAt.toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour12: false })}
                </span>
              </div>
            )}

            {/* State Loading */}
            {slotsLoading && (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-on-surface-variant">
                <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
                <span className="font-label-sm text-label-sm">Đang kiểm tra ca trống thời gian thực...</span>
              </div>
            )}

            {/* State Error */}
            {slotsError && !slotsLoading && (
              <div className="p-4 rounded-xl bg-error-container/20 border border-error/40 text-error flex items-center gap-3">
                <span className="material-symbols-outlined text-[20px]">error</span>
                <span className="font-body-sm text-body-sm">{slotsError}</span>
              </div>
            )}

            {/* Slots Grid */}
            {!slotsLoading && !slotsError && courtSlots.length === 0 && (
              <div className="py-10 text-center text-on-surface-variant font-body-sm">
                Không tìm thấy ca thi đấu nào cho sân này vào ngày {selectedDateStr}. Vui lòng chọn ngày khác.
              </div>
            )}

            {!slotsLoading && !slotsError && courtSlots.length > 0 && isFacilitySuspended(facility) && (
              <div role="note" className="mt-space-xs px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-[13px] font-semibold">
                {FACILITY_SUSPENDED_TEXT}. Tạm thời chưa nhận đặt ca mới.
              </div>
            )}

            {!slotsLoading && !slotsError && courtSlots.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-space-sm pt-space-xs">
                {courtSlots.map((slot) => {
                  // Cơ sở tạm ngưng: ca xám lại nhưng vẫn bấm được để báo lý do
                  const suspended = isFacilitySuspended(facility)
                  const isAvailable = isSlotOpen(slot) && !suspended
                  const isSelected = selectedSlots.some((s) => s.id === slot.id)
                  const locking = isSlotLocking(slot)
                  const startStr = formatTimeSlot(slot.startTime)
                  const endStr = formatTimeSlot(slot.endTime)

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!isAvailable && !suspended}
                      aria-disabled={suspended || undefined}
                      title={suspended ? FACILITY_SUSPENDED_TEXT : locking ? SLOT_LOCKING_TEXT : undefined}
                      onClick={() => handleToggleSlot(slot, activeCourt)}
                      className={`relative p-3.5 rounded-xl flex flex-col justify-between text-left transition-all border ${
                        isSelected
                          ? 'bg-surface-container-high border-secondary-container shadow-[0_0_20px_rgba(52,255,140,0.35)] ring-2 ring-secondary-container/60 scale-[1.02] cursor-pointer'
                          : isAvailable
                          ? 'bg-surface-container hover:bg-surface-container-high border-emerald-500/30 hover:border-emerald-400 cursor-pointer'
                          : 'bg-surface-container-lowest/40 opacity-50 border-outline-variant/10 cursor-not-allowed'
                      }`}
                    >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-headline-sm text-headline-sm text-bold text-on-surface flex items-center gap-1.5">
                      {startStr} - {endStr}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold uppercase ${
                      isSelected ? 'bg-secondary-container/30 text-secondary-container' : 'bg-primary/10 text-primary border border-primary/20'
                    }`}>
                      {formatDuration(slot.durationHours)}
                    </span>
                  </div>
                  {isSelected ? (
                    <span className="material-symbols-outlined text-secondary-container text-[18px]">
                      check_circle
                    </span>
                  ) : isAvailable ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                  ) : (
                    <span className="material-symbols-outlined text-red-400 text-[16px]">lock</span>
                  )}

                      <div className="mt-3 pt-2 border-t border-outline-variant/10 flex items-center justify-between">
                        <span className="font-label-sm text-xs text-on-surface-variant">
                          {isSelected ? (
                            <strong className="text-secondary-container">Đang chọn</strong>
                          ) : isAvailable ? (
                            'Có thể đặt'
                          ) : slot.isPast ? (
                            'Đã qua'
                          ) : locking ? (
                            SLOT_LOCKING_TEXT
                          ) : slot.status === 'Maintenance' ? (
                            'Bảo trì'
                          ) : (
                            'Đã đặt'
                          )}
                        </span>
                        <span className="font-label-md text-label-md font-bold text-primary">
                          {Number(slot.price || 0).toLocaleString('vi-VN')} Điểm
                        </span>
                        <PricePeriodTag slot={slot} />
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Chi tiết sân con từ GET /api/v1/facilities/{facilityId}/courts/{courtId} */}
          {activeCourt && (
            <div className="p-space-lg rounded-2xl bg-surface-container-low border border-outline-variant/10 flex flex-col gap-space-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-xl">sports_score</span>
                  <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">
                    Thông Tin Sân: {activeCourtDetail?.name || activeCourt.name}
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400">
                  {activeCourtDetail?.status || activeCourt.status || 'ACTIVE'}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs mt-1">
                <div className="p-2.5 rounded-xl bg-surface-container flex flex-col">
                  <span className="text-on-surface-variant">Môn thi đấu</span>
                  <strong className="text-on-surface font-semibold">{activeCourtDetail?.categoryName || activeCourt.sportName}</strong>
                </div>
                <div className="p-2.5 rounded-xl bg-surface-container flex flex-col">
                  <span className="text-on-surface-variant">Giá mặc định</span>
                  <strong className="text-primary font-semibold">
                    {Number(activeCourtDetail?.defaultPrice || activeCourt.defaultPrice) > 0
                      ? `${Number(activeCourtDetail?.defaultPrice || activeCourt.defaultPrice).toLocaleString('vi-VN')} Điểm/h`
                      : 'Chưa cập nhật'}
                  </strong>
                </div>
                <div className="p-2.5 rounded-xl bg-surface-container flex flex-col">
                  <span className="text-on-surface-variant">Mặt sân</span>
                  <strong className="text-on-surface font-semibold">{activeCourtDetail?.surfaceType || 'Chưa cập nhật'}</strong>
                </div>
                <div className="p-2.5 rounded-xl bg-surface-container flex flex-col">
                  <span className="text-on-surface-variant">Tình trạng ca</span>
                  <strong className="text-emerald-400 font-semibold">{courtSlots.length} ca trong ngày</strong>
                </div>
              </div>
            </div>
          )}

          {/* Shop tại sân: GET /api/v1/shop/facilities/{facilityId}/products (trả tiền tại quầy) */}
          <FacilityShop facilityId={facility?.id} />

          {/* Giải đấu tại cơ sở này */}
          {facilityTournaments.length > 0 && (
            <div className="snx-card snx-stack" style={{ gap: 10 }}>
              <h3 className="snx-card-title" style={{ fontSize: 17 }}>Giải đấu tại sân này ({facilityTournaments.length})</h3>
              <div className="snx-list">
                {facilityTournaments.slice(0, 5).map((t) => (
                  <div key={t.id} className="snx-list-item">
                    <span className="material-symbols-outlined" style={{ color: '#ca8a04' }}>emoji_events</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{ fontSize: 14 }}>{t.name}</strong>
                      <div className="snx-muted">{t.sport} · {t.starts ? new Date(t.starts).toLocaleDateString('vi-VN') : '—'}</div>
                    </div>
                    <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => navigate(`/tournament?tournamentId=${encodeURIComponent(t.id)}`)}>Xem</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Đánh giá cơ sở thể thao từ GET /api/v1/facilities/{facilityId}/reviews */}
          <div className="p-space-lg rounded-2xl bg-surface-container-low border border-outline-variant/10 flex flex-col gap-space-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-amber-400">reviews</span>
                  Đánh Giá & Nhận Xét ({reviewsList.length})
                </h3>
                <span className="text-xs text-on-surface-variant">
                  Phản hồi chân thực từ các vận động viên và người chơi đã check-in tại sân
                </span>
              </div>
              {/* Star filter buttons */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {[0, 5, 4, 3].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRatingFilter(star)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      reviewRatingFilter === star
                        ? 'bg-amber-500 text-black font-extrabold shadow-sm'
                        : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {star === 0 ? 'Tất cả' : `${star} ★`}
                  </button>
                ))}
              </div>
            </div>

            {reviewsLoading ? (
              <div className="py-6 text-center text-xs text-on-surface-variant">Đang tải đánh giá từ hệ thống...</div>
            ) : reviewsList.length === 0 ? (
              <div className="py-6 text-center text-xs text-on-surface-variant bg-surface-container/40 rounded-xl">
                Chưa có đánh giá nào {reviewRatingFilter > 0 ? `cho mức ${reviewRatingFilter} sao` : 'cho cụm sân này'}. Hãy là người đầu tiên trải nghiệm và chia sẻ nhận xét!
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {reviewsList.map((rev, index) => (
                  <div
                    key={rev.id || `review-${index}`}
                    className="p-3.5 rounded-xl bg-surface-container/70 border border-outline-variant/10 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-emerald-800 text-white flex items-center justify-center font-bold text-xs">
                          {(rev.userFullName || rev.authorName || 'P')[0]?.toUpperCase()}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-on-surface">
                            {rev.userFullName || rev.authorName || 'Người chơi SportNexus'}
                          </span>
                          {/* Lượt chơi: "Sân 2 · 19:00 05/12" hoặc tên giải (đánh giá cũ không có thì ẩn) */}
                          {reviewPlayLine(rev) && <span className="text-xs text-on-surface-variant">{reviewPlayLine(rev)}</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <span
                            key={i}
                            className={`material-symbols-outlined text-[16px] ${
                              i < (rev.rating || 5) ? 'text-amber-400' : 'text-neutral-600'
                            }`}
                          >
                            star
                          </span>
                        ))}
                      </div>
                    </div>
                    {rev.comment && (
                      <p className="text-xs text-on-surface-variant m-0 leading-relaxed pl-9">
                        "{rev.comment}"
                      </p>
                    )}
                    {rev.createdAt && (
                      <span className="text-[10px] text-neutral-500 pl-9">
                        {new Date(rev.createdAt).toLocaleDateString('vi-VN')}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>


        {/* Right Column: Checkout Summary */}
        <div className="lg:col-span-4 sticky top-24 flex flex-col gap-space-md">
          <div className="p-space-lg rounded-2xl bg-surface-container-low backdrop-blur-2xl shadow-[0_16px_40px_rgba(0,0,0,0.6)] flex flex-col gap-space-lg border border-outline-variant/10">
            <div className="flex items-center justify-between">
              <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">Tóm Tắt Đặt Sân</h3>
              <span className="font-label-sm text-label-sm px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                {selectedSlots.length} Ca đã chọn
              </span>
            </div>

            {/* Cụm Sân & Ngày */}
            <div className="p-space-md rounded-xl bg-surface-container flex flex-col gap-space-xs">
              <div className="flex items-center justify-between">
                <span className="font-label-sm text-label-sm text-primary font-bold uppercase tracking-wider">
                  {facility?.name || 'Cụm Sân SportNexus'}
                </span>
                <span className="font-label-sm text-label-sm text-on-surface-variant font-semibold">
                  {selectedDateStr}
                </span>
              </div>
              <span className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                {facility?.address || 'Hồ Chí Minh'}
              </span>
            </div>

            {/* Danh sách các ca đã chọn */}
            <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-1">
              {selectedSlots.length === 0 ? (
                <div className="p-4 rounded-xl bg-surface-container/50 text-center text-on-surface-variant text-body-sm">
                  Chưa chọn ca thi đấu nào. Nhấp vào các ca màu xanh lá để chọn giờ thi đấu.
                </div>
              ) : (
                selectedSlots.map((s, idx) => (
                  <div
                    key={s.id}
                    className="p-space-sm rounded-xl bg-surface-container-high border border-primary/20 flex items-center justify-between"
                  >
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md font-bold text-on-surface">
                        {s.courtName} • {s.formattedStart} - {s.formattedEnd}
                      </span>
                      <span className="font-label-sm text-xs text-on-surface-variant">
                        Ca #{idx + 1} ({s.sportName})
                      </span>
                    </div>
                    <span className="font-label-md text-label-md font-bold text-primary">
                      {Number(s.price || 0).toLocaleString('vi-VN')} Điểm
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Đặt định kỳ: lặp lại các ca đã chọn vào các thứ đã chọn trong N tuần */}
            {selectedSlots.length > 0 && <RepeatBookingPanel repeat={repeat} />}

            {/* Chế độ đặt theo Bước 3 */}
            {selectedSlots.length > 0 && !repeatSlots.length && (
              <div className="p-3 rounded-xl bg-surface-container text-xs text-on-surface-variant flex items-center justify-between">
                <span>Chế độ đặt (Bước 3):</span>
                <strong className="text-primary">
                  {bookingPayloadConfig.isConsecutive
                    ? `Cách 1: ${bookingPayloadConfig.numberOfSlots} ca liên tiếp`
                    : `Cách 2: ${bookingPayloadConfig.courtSlotIds.length} ca rời nhau`}
                </strong>
              </div>
            )}

            {/* Giảm giá đặt gói: đủ ca thì gạch giá cũ + giá mới; chưa đủ thì gợi ý chọn thêm N ca */}
            {selectedSlots.length > 0 && <BulkDiscountNote total={orderTotal} isPackage={orderIsPackage} percent={discountPercent} />}

            {/* Total Amount */}
            <div className="pt-space-md flex items-baseline justify-between border-t border-outline-variant/20">
              <div className="flex flex-col">
                <span className="font-label-md text-label-md uppercase tracking-wider text-on-surface-variant font-bold">
                  Tổng tiền dự kiến
                </span>
                <small className="text-xs text-on-surface-variant font-medium">
                  (Server sẽ tự tính lại chính xác ở Bước 3)
                </small>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="font-display-lg text-display-lg font-extrabold text-primary leading-none tracking-tight">
                  {orderDiscount.payable.toLocaleString('vi-VN')}
                </span>
                <span className="font-headline-sm text-headline-sm text-primary font-bold">Điểm</span>
              </div>
            </div>

            {/* Chủ sân bị Admin khóa: cơ sở vẫn xem được nhưng tạm ngừng nhận đặt sân */}
            {facility?.isOwnerLocked && (
              <p className="text-sm font-bold text-red-600 text-center mb-space-sm">Cơ sở tạm ngừng nhận đặt sân.</p>
            )}
            <button
              type="button"
              disabled={facility?.isOwnerLocked || selectedSlots.length === 0 || checkingOut || !repeat.ready}
              className="w-full py-space-md rounded-xl bg-primary-container hover:bg-primary-fixed text-on-primary font-headline-sm text-headline-sm font-extrabold flex items-center justify-center gap-space-sm transition-all shadow-[0_0_28px_rgba(0,229,255,0.45)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              onClick={handleCheckout}
            >
              <span>
                {facility?.isOwnerLocked
                  ? 'Cơ sở tạm ngừng nhận đặt sân'
                  : checkingOut
                  ? 'Đang kiểm tra ca còn trống…'
                  : selectedSlots.length > 0
                  ? `Xác Nhận & Tiếp Tục Thanh Toán (${orderSlotCount} Ca)`
                  : 'Vui Lòng Chọn Ít Nhất 1 Ca Sân'}
              </span>
              <span className="material-symbols-outlined text-[22px]">arrow_forward</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

export default CourtDetails
