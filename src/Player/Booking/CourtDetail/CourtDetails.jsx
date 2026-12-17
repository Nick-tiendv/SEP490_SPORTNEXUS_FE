import { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import { toast } from 'sonner'
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { categoryToSportKey, getFacilities, getFacilityById, getFacilityReviews, getFacilityCourtById } from '../../../api/player/facilityApi.js'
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
import { sportStyle } from '../../Context/sportStyle.js'
import './court-detail.css'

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
  // Từ trang Đặt sân sang: mở đúng ngày người chơi đang lọc (nếu nằm trong 7 ngày tới)
  const [selectedDateStr, setSelectedDateStr] = useState(() =>
    dateList.some((d) => d.dateStr === location.state?.date) ? location.state.date : dateList[0]?.dateStr || '')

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
  // byMe: sự kiện realtime do chính mình gây ra (giữ chỗ / đặt ở tab hoặc thiết bị khác)Reload Window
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
      toast.warning('Vui lòng chọn ít nhất 1 ca sân còn trống trước khi tiếp tục.')
      return
    }

    const GUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    const validSlots = selectedSlots.filter((s) => GUID_REGEX.test(s.id))
    if (validSlots.length === 0) {
      toast.error('Ca sân được chọn không còn hợp lệ. Vui lòng chọn ca sân trong danh sách ca trống.')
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

  // Các môn của cụm sân (lấy theo sân con) để hiện nhãn màu môn
  const facilitySports = [...new Set(courtsList.map((c) => c.sportName).filter(Boolean))]
  // Chỉ hiện ảnh thật của cơ sở (không dùng ảnh nền chung làm ảnh cơ sở)
  const facilityPhoto = heroImage === '/sports-bg.jpg' ? null : heroImage
  const openSlotCount = courtSlots.filter((s) => s.status === 'Available' && s.isBookable && !s.isPast).length

  return (
    <div className="snx-page cd-page">
      <button type="button" className="cd-link-btn cd-back" onClick={() => navigate('/court-finder')}>
        <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
        Tìm cụm sân khác
      </button>

      {/* Thông tin cụm sân */}
      <header className="cd-facility-head">
        {facilityPhoto && <img className="cd-facility-photo" src={facilityPhoto} alt={facility?.name || ''} />}
        <div className="cd-facility-copy">
          {facilitySports.length > 0 && (
            <div className="cd-facility-tags">
              {facilitySports.map((name) => (
                <span key={name} className="snx-sport-tag" style={sportStyle(categoryToSportKey(name))}>{name}</span>
              ))}
            </div>
          )}
          <h1>{facility?.name || 'Cụm sân thể thao'}</h1>
          <p className="cd-facility-meta">
            {[
              facility?.address || 'Chưa cập nhật địa chỉ',
              facility?.openTime ? `Mở cửa ${facility.openTime.slice(0, 5)} - ${facility.closeTime?.slice(0, 5)}` : null,
              `${courtsList.length} sân con`,
            ].filter(Boolean).join(' · ')}
          </p>
          <div className="cd-facility-facts">
            <span>
              <span className="material-symbols-outlined cd-star" aria-hidden="true">star</span>
              <strong>{facility?.averageRating > 0 ? Number(facility.averageRating).toFixed(1) : '—'}</strong>
              {facility?.reviewCount > 0 ? `(${facility.reviewCount} đánh giá)` : '(Chưa có đánh giá)'}
            </span>
            {facility?.phone && (
              <a href={`tel:${facility.phone}`}>
                <span className="material-symbols-outlined" aria-hidden="true">call</span>
                {facility.phone}
              </a>
            )}
          </div>
          {facility?.description && <p className="cd-facility-desc">{facility.description}</p>}
        </div>
      </header>

      <div className="cd-body">
        <div className="cd-main">
          {/* Khung đặt sân: 1 chọn ngày → 2 chọn sân → 3 chọn ca */}
          <section className="cd-panel cd-booking" aria-label="Đặt sân">
          <div className="cd-step">
            <div className="cd-step-head">
              <h2><span className="cd-step-num">1</span>Chọn ngày</h2>
              <span className="cd-step-count">{courtSlots.length > 0 ? `${openSlotCount} ca trống` : 'Đang tải lịch ca'}</span>
            </div>
            <div className="cd-dates" role="group" aria-label="Chọn ngày">
              {dateList.map((item) => {
                const isSelected = item.dateStr === selectedDateStr
                return (
                  <button
                    key={item.dateStr}
                    type="button"
                    className="cd-date"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedDateStr(item.dateStr)}
                  >
                    <span className="cd-date-dow">{item.dayOfWeek}</span>
                    <strong>{item.dayNum}</strong>
                    <span className="cd-date-month">Th{item.monthNum}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Sân con trong cụm */}
          <div className="cd-step">
            <div className="cd-step-head">
              <h2>
                <span className="cd-step-num">2</span>Chọn sân ({courtsList.length})
                {facilityAvailability?.availableSlots != null && <span className="cd-step-count"> · còn {facilityAvailability.availableSlots} ca trống</span>}
              </h2>
              {selectedSlots.length > 0 && (
                <button type="button" className="cd-link-btn" onClick={handleClearSelectedSlots}>
                  Bỏ chọn tất cả ({selectedSlots.length})
                </button>
              )}
            </div>
            <div className="cd-tabs" role="group" aria-label="Chọn sân con">
              {courtsList.map((court) => {
                const isCurrentCourt = court.id === activeCourt?.id
                const countSelectedInThisCourt = selectedSlots.filter((s) => s.courtId === court.id).length
                const courtAvail = availabilityByCourtId.get(String(court.id))
                return (
                  <button
                    key={court.id}
                    type="button"
                    className="cd-tab"
                    aria-pressed={isCurrentCourt}
                    onClick={() => setSelectedCourtId(court.id)}
                  >
                    <strong>
                      {court.name}
                      {countSelectedInThisCourt > 0 && <span className="cd-tab-count">{countSelectedInThisCourt}</span>}
                    </strong>
                    <span>
                      {court.sportName} · {court.status === 'ACTIVE' ? 'Hoạt động' : 'Tạm ngưng'}
                      {courtAvail?.availableSlots != null ? ` · ${courtAvail.availableSlots} ca trống` : ''}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Lịch ca của sân con (GET /api/v1/courts/{courtId}/slots) */}
          <div className="cd-step">
            <BulkDiscountBanner percent={discountPercent} />
            <div className="cd-panel-head">
              <div>
                <h2 className="cd-step-title"><span className="cd-step-num">3</span>Chọn ca · {activeCourt?.name || 'Sân con'} · {dateList.find((d) => d.dateStr === selectedDateStr)?.label || selectedDateStr}</h2>
                <p>Bấm ca còn trống để chọn. Độ dài mỗi ca theo cài đặt của chủ sân, chọn nhiều ca liền nhau để chơi lâu hơn.</p>
              </div>
              <button type="button" className="cd-btn" onClick={handleSelectAllCourtAvailableSlots}>
                <span className="material-symbols-outlined" aria-hidden="true">select_all</span>
                Chọn tất cả ca trống
              </button>
            </div>

            <ul className="cd-legend" aria-label="Chú thích">
              <li><span className="cd-legend-swatch cd-legend-swatch--open" />Còn trống</li>
              <li><span className="cd-legend-swatch cd-legend-swatch--picked" />Đang chọn</li>
              <li><span className="cd-legend-swatch cd-legend-swatch--taken" />Đã đặt / bảo trì / đã qua giờ</li>
            </ul>

            {/* Realtime: lưới ca tự làm mới; ca đang chọn bị người khác đặt sẽ tự bỏ chọn */}
            {slotsCheckedAt && !slotsLoading && (
              <p className="cd-panel-note">
                Tự cập nhật tình trạng ca mỗi {SLOT_REFRESH_MS / 1000} giây · lần cuối lúc{' '}
                {slotsCheckedAt.toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour12: false })}
              </p>
            )}

            {slotsLoading && (
              <div className="cd-slots" aria-busy="true" aria-label="Đang tải lịch ca">
                {Array.from({ length: 8 }).map((_, i) => <div key={i} className="cd-slot-skeleton" />)}
              </div>
            )}

            {slotsError && !slotsLoading && (
              <div className="cd-panel-error" role="alert">
                <span className="material-symbols-outlined" aria-hidden="true">error</span>
                <span>{slotsError}</span>
              </div>
            )}

            {!slotsLoading && !slotsError && courtSlots.length === 0 && (
              <p className="cd-panel-empty">Sân này chưa có ca nào vào ngày {selectedDateStr}. Vui lòng chọn ngày khác.</p>
            )}

            {!slotsLoading && !slotsError && courtSlots.length > 0 && isFacilitySuspended(facility) && (
              <div role="note" className="cd-panel-warn">
                {FACILITY_SUSPENDED_TEXT}. Tạm thời chưa nhận đặt ca mới.
              </div>
            )}

            {!slotsLoading && !slotsError && courtSlots.length > 0 && (
              <div className="cd-slots">
                {courtSlots.map((slot) => {
                  // Cơ sở tạm ngưng: ca xám lại nhưng vẫn bấm được để báo lý do
                  const suspended = isFacilitySuspended(facility)
                  const isAvailable = isSlotOpen(slot) && !suspended
                  const isSelected = selectedSlots.some((s) => s.id === slot.id)
                  const locking = isSlotLocking(slot)
                  const startStr = formatTimeSlot(slot.startTime)
                  const endStr = formatTimeSlot(slot.endTime)
                  const state = isSelected ? 'picked' : isAvailable ? 'open' : 'taken'

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      className="cd-slot"
                      data-state={state}
                      disabled={!isAvailable && !suspended}
                      aria-disabled={suspended || undefined}
                      aria-pressed={isSelected}
                      title={suspended ? FACILITY_SUSPENDED_TEXT : locking ? SLOT_LOCKING_TEXT : undefined}
                      onClick={() => handleToggleSlot(slot, activeCourt)}
                    >
                      <span className="cd-slot-time">
                        {startStr} - {endStr}
                        {isSelected && <span className="material-symbols-outlined" aria-hidden="true">check_circle</span>}
                        {!isSelected && !isAvailable && <span className="material-symbols-outlined" aria-hidden="true">lock</span>}
                      </span>
                      <span className="cd-slot-duration">{formatDuration(slot.durationHours)}</span>
                      <span className="cd-slot-foot">
                        <span className="cd-slot-status">
                          {isSelected
                            ? 'Đang chọn'
                            : isAvailable
                            ? 'Có thể đặt'
                            : slot.isPast
                            ? 'Đã qua'
                            : locking
                            ? SLOT_LOCKING_TEXT
                            : slot.status === 'Maintenance'
                            ? 'Bảo trì'
                            : 'Đã đặt'}
                        </span>
                        <strong className="cd-slot-price">{Number(slot.price || 0).toLocaleString('vi-VN')} Điểm</strong>
                      </span>
                      <PricePeriodTag slot={slot} />
                    </button>
                  )
                })}
              </div>
            )}
          </div>
          </section>

          {/* Chi tiết sân con từ GET /api/v1/facilities/{facilityId}/courts/{courtId} */}
          {activeCourt && (
            <section className="cd-panel cd-panel--flat">
              <div className="cd-panel-head">
                <h3>Thông tin sân · {activeCourtDetail?.name || activeCourt.name}</h3>
                <span className="cd-panel-badge">{(activeCourtDetail?.status || activeCourt.status || 'ACTIVE') === 'ACTIVE' ? 'Đang hoạt động' : 'Tạm ngưng'}</span>
              </div>
              <dl className="cd-facts">
                <div>
                  <dt>Môn thi đấu</dt>
                  <dd>{activeCourtDetail?.categoryName || activeCourt.sportName}</dd>
                </div>
                <div>
                  <dt>Giá mặc định</dt>
                  <dd>
                    {Number(activeCourtDetail?.defaultPrice || activeCourt.defaultPrice) > 0
                      ? `${Number(activeCourtDetail?.defaultPrice || activeCourt.defaultPrice).toLocaleString('vi-VN')} Điểm/h`
                      : 'Chưa cập nhật'}
                  </dd>
                </div>
                <div>
                  <dt>Mặt sân</dt>
                  <dd>{activeCourtDetail?.surfaceType || 'Chưa cập nhật'}</dd>
                </div>
                <div>
                  <dt>Số ca trong ngày</dt>
                  <dd>{courtSlots.length} ca</dd>
                </div>
              </dl>
            </section>
          )}

          {/* Shop tại sân: GET /api/v1/shop/facilities/{facilityId}/products (trả tiền tại quầy) */}
          <div className="cd-flat">
            <FacilityShop facilityId={facility?.id} />
          </div>

          {/* Giải đấu tại cơ sở này */}
          {facilityTournaments.length > 0 && (
            <section className="cd-panel cd-panel--flat">
              <div className="cd-panel-head">
                <h2>Giải đấu tại sân này ({facilityTournaments.length})</h2>
              </div>
              <div className="cd-list">
                {facilityTournaments.slice(0, 5).map((t) => (
                  <div key={t.id} className="cd-item">
                    <span className="material-symbols-outlined cd-item-icon" aria-hidden="true">emoji_events</span>
                    <div className="cd-item-main">
                      <strong className="cd-item-title">{t.name}</strong>
                      <div className="cd-item-meta">{t.sport} · {t.starts ? new Date(t.starts).toLocaleDateString('vi-VN') : '—'}</div>
                    </div>
                    <button type="button" className="cd-btn" onClick={() => navigate(`/tournament?tournamentId=${encodeURIComponent(t.id)}`)}>Xem</button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Đánh giá cơ sở thể thao từ GET /api/v1/facilities/{facilityId}/reviews */}
          <section className="cd-panel cd-panel--flat">
            <div className="cd-panel-head">
              <h2>Đánh giá ({reviewsList.length})</h2>
              <div className="cd-chips" role="group" aria-label="Lọc theo số sao">
                {[0, 5, 4, 3].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className="cd-chip"
                    aria-pressed={reviewRatingFilter === star}
                    onClick={() => setReviewRatingFilter(star)}
                  >
                    {star === 0 ? 'Tất cả' : `${star} ★`}
                  </button>
                ))}
              </div>
            </div>

            {reviewsLoading ? (
              <div className="cd-list" aria-busy="true"><div className="cd-skeleton" /><div className="cd-skeleton" /></div>
            ) : reviewsList.length === 0 ? (
              <p className="cd-note">
                Chưa có đánh giá nào {reviewRatingFilter > 0 ? `cho mức ${reviewRatingFilter} sao` : 'cho cụm sân này'}.
              </p>
            ) : (
              <div className="cd-list">
                {reviewsList.map((rev, index) => (
                  <article key={rev.id || `review-${index}`} className="cd-item cd-review">
                    <span className="cd-review-avatar" aria-hidden="true">
                      {(rev.userFullName || rev.authorName || 'P')[0]?.toUpperCase()}
                    </span>
                    <div className="cd-item-main">
                      <div className="cd-review-head">
                        <strong className="cd-item-title">{rev.userFullName || rev.authorName || 'Người chơi SportNexus'}</strong>
                        <span className="cd-stars" aria-label={`${rev.rating || 5} trên 5 sao`}>
                          {Array.from({ length: 5 }).map((_, i) => (
                            <span key={i} className="material-symbols-outlined" data-on={i < (rev.rating || 5) || undefined} aria-hidden="true">star</span>
                          ))}
                        </span>
                      </div>
                      {/* Lượt chơi: "Sân 2 · 19:00 05/12" hoặc tên giải (đánh giá cũ không có thì ẩn) */}
                      {(reviewPlayLine(rev) || rev.createdAt) && (
                        <div className="cd-item-meta">
                          {[reviewPlayLine(rev), rev.createdAt ? new Date(rev.createdAt).toLocaleDateString('vi-VN') : null].filter(Boolean).join(' · ')}
                        </div>
                      )}
                      {rev.comment && <p className="cd-review-text">{rev.comment}</p>}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Tóm tắt đặt sân */}
        <aside className="cd-aside">
          <div className="cd-panel cd-summary">
            <div className="cd-panel-head">
              <h3>Tóm tắt đặt sân</h3>
              <span className="cd-panel-badge">{selectedSlots.length} ca đã chọn</span>
            </div>

            <div className="cd-summary-place">
              <strong>{facility?.name || 'Cụm sân'}</strong>
              <span>{[facility?.address, selectedDateStr].filter(Boolean).join(' · ')}</span>
            </div>

            <div className="cd-summary-slots">
              {selectedSlots.length === 0 ? (
                <p className="cd-panel-empty">Chưa chọn ca nào. Bấm vào ca còn trống trong lịch để chọn giờ chơi.</p>
              ) : (
                selectedSlots.map((s, idx) => (
                  <div key={s.id} className="cd-summary-slot">
                    <div>
                      <strong>{s.courtName} · {s.formattedStart} - {s.formattedEnd}</strong>
                      <span>Ca {idx + 1} · {s.sportName}</span>
                    </div>
                    <strong>{Number(s.price || 0).toLocaleString('vi-VN')} Điểm</strong>
                  </div>
                ))
              )}
            </div>

            {/* Đặt định kỳ: lặp lại các ca đã chọn vào các thứ đã chọn trong N tuần */}
            {selectedSlots.length > 0 && <RepeatBookingPanel repeat={repeat} />}

            {selectedSlots.length > 0 && !repeatSlots.length && (
              <div className="cd-summary-line">
                <span>Kiểu đặt</span>
                <strong>
                  {bookingPayloadConfig.isConsecutive
                    ? `${bookingPayloadConfig.numberOfSlots} ca liên tiếp`
                    : `${bookingPayloadConfig.courtSlotIds.length} ca rời nhau`}
                </strong>
              </div>
            )}

            {/* Giảm giá đặt gói: đủ ca thì gạch giá cũ + giá mới; chưa đủ thì gợi ý chọn thêm N ca */}
            {selectedSlots.length > 0 && <BulkDiscountNote total={orderTotal} isPackage={orderIsPackage} percent={discountPercent} />}

            <div className="cd-summary-total">
              <div>
                <span>Tổng tiền dự kiến</span>
                <small>Giá chính xác được tính lại ở bước thanh toán</small>
              </div>
              <strong>{orderDiscount.payable.toLocaleString('vi-VN')} <small>Điểm</small></strong>
            </div>

            {/* Chủ sân bị Admin khóa: cơ sở vẫn xem được nhưng tạm ngừng nhận đặt sân */}
            {facility?.isOwnerLocked && <p className="cd-panel-warn">Cơ sở tạm ngừng nhận đặt sân.</p>}
            <button
              type="button"
              className="cd-btn cd-btn--primary cd-btn--block"
              disabled={facility?.isOwnerLocked || selectedSlots.length === 0 || checkingOut || !repeat.ready}
              onClick={handleCheckout}
            >
              {facility?.isOwnerLocked
                ? 'Cơ sở tạm ngừng nhận đặt sân'
                : checkingOut
                ? 'Đang kiểm tra ca còn trống…'
                : selectedSlots.length > 0
                ? `Tiếp tục thanh toán (${orderSlotCount} ca)`
                : 'Chọn ít nhất 1 ca để đặt'}
              <span className="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default CourtDetails
