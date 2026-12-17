// Dashboard.jsx: trang chủ chủ sân, trả lời "ngay lúc này ở sân có gì, mình cần làm gì".
// Tình trạng từng sân, khách sắp đến (check-in tay), việc cần để ý, lịch cả ngày.
// Biểu đồ / số liệu theo kỳ nằm ở trang Thống kê (OwnerStatistics.jsx).

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { checkInBooking, getCourts, getOwnerBookings, getOwnerDashboard } from '../../api/owner'
import { useOwnerContext } from '../Layout/ownerContext.js'
import NoFacilityState from '../NoFacilityState.jsx'
import { useLiveRefresh } from '../../hooks/useLiveRefresh.js'
import { categoryToSportKey } from '../../api/player/facilityApi.js'
import heroBadminton from '../../assets/home/hero-badminton.jpg'
import heroPickleball from '../../assets/home/hero-pickleball.jpg'
import heroFootball from '../../assets/home/hero-football.jpg'
import heroBasketball from '../../assets/home/hero-basketball.jpg'
import heroTennis from '../../assets/home/hero-tennis.jpg'
import heroVolleyball from '../../assets/home/hero-volleyball.jpg'
import cardCourt from '../../assets/home/card-court.jpg'
import cardLfg from '../../assets/home/card-lfg.jpg'
import cardTournament from '../../assets/home/card-tournament.jpg'
import cardQr from '../../assets/home/card-qr.jpg'
import './ownerHome.css'

const VN_TIME_ZONE = 'Asia/Ho_Chi_Minh'
const todayVN = () => new Intl.DateTimeFormat('en-CA', { timeZone: VN_TIME_ZONE }).format(new Date())
const toClock = (value) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: VN_TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(value))
const hourVN = (ms) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: VN_TIME_ZONE, hour: '2-digit', hour12: false }).format(new Date(ms)))
// Giờ trong ngày (theo giờ VN) dạng số thập phân, dùng để đặt thanh trên lịch cả ngày
const dayHours = (value) => {
  const [h, m] = toClock(value).split(':').map(Number)
  return h + m / 60
}
const formatPoints = (num) => `${new Intl.NumberFormat('vi-VN').format(Number(num) || 0)} Điểm`
const status = (booking) => String(booking.bookingStatus || '').toUpperCase()
const isCheckedIn = (booking) => status(booking) === 'CHECKED_IN'
const customerOf = (booking) => booking.customerName || (booking.isWalkIn ? 'Khách vãng lai' : 'Khách hàng')

// "còn 25 phút" / "còn 2 giờ" / "còn 1 giờ 30 phút"
const untilText = (ms) => {
  const minutes = Math.max(0, Math.round(ms / 60000))
  if (minutes < 60) return `còn ${minutes} phút`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `còn ${h} giờ ${m} phút` : `còn ${h} giờ`
}

const greeting = (ms) => {
  const h = hourVN(ms)
  if (h < 11) return 'Chào buổi sáng'
  if (h < 13) return 'Chào buổi trưa'
  if (h < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

// Ảnh hero theo môn chiếm nhiều sân nhất của cơ sở (ảnh chung khi chưa có sân / môn chưa có ảnh)
const HERO_IMG = {
  badminton: heroBadminton,
  pickleball: heroPickleball,
  football: heroFootball,
  basketball: heroBasketball,
  tennis: heroTennis,
  volleyball: heroVolleyball,
}
const QUICK_LINKS = [
  { to: '/owner/schedule', title: 'Lịch đặt sân', desc: 'Lưới ca theo ngày, nhận khách vãng lai.', icon: 'calendar_month', img: cardCourt },
  { to: '/owner/bookings', title: 'Đơn đặt sân', desc: 'Tra cứu, check-in, hoàn tiền từng đơn.', icon: 'receipt_long', img: cardLfg },
  { to: '/owner/check-qr', title: 'Quét QR check-in', desc: 'Xác nhận khách vào sân bằng mã vé.', icon: 'qr_code_scanner', img: cardQr },
  { to: '/owner/tournament', title: 'Giải đấu', desc: 'Tạo giải, xếp lịch, nhập kết quả.', icon: 'emoji_events', img: cardTournament },
]

const SOON_MINUTES = 30
const UPCOMING_LIMIT = 5

// Tình trạng một sân tại thời điểm now, từ các đơn hôm nay của sân đó (đã sắp theo giờ)
function courtState(court, bookings, now) {
  if (String(court.status).toUpperCase() !== 'ACTIVE') {
    return { kind: 'off', label: 'Tạm ngưng', title: 'Đang tạm ngưng', note: 'Mở lại ở mục Sân & giá' }
  }
  const current = bookings.find((b) => new Date(b.startTime) <= now && new Date(b.endTime) > now)
  if (current) {
    const start = new Date(current.startTime).getTime()
    const end = new Date(current.endTime).getTime()
    const progress = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100))
    const arrived = isCheckedIn(current)
    return {
      kind: arrived ? 'playing' : 'waiting',
      label: arrived ? 'Đang chơi' : 'Chờ khách',
      title: customerOf(current),
      note: `${untilText(end - now)} · tới ${toClock(current.endTime)}`,
      progress,
    }
  }
  const next = bookings.find((b) => new Date(b.startTime) > now)
  if (next && new Date(next.startTime) - now <= SOON_MINUTES * 60000) {
    return { kind: 'soon', label: 'Sắp có khách', title: `${customerOf(next)} · ${toClock(next.startTime)}`, note: `Bắt đầu ${untilText(new Date(next.startTime) - now)}` }
  }
  return {
    kind: 'free',
    label: 'Đang trống',
    title: next ? `Trống tới ${toClock(next.startTime)}` : 'Trống đến hết ngày',
    note: next ? `Khách tiếp theo: ${customerOf(next)}` : 'Chưa có đơn nào sau giờ này',
  }
}

export default function Dashboard() {
  const { facilityId, facility, facilities, wallet, profile, loading: layoutLoading } = useOwnerContext()
  const [now, setNow] = useState(() => Date.now())
  const [liveKey, setLiveKey] = useState(0)
  // Dữ liệu gắn với cơ sở để không hiện nhầm số liệu cũ khi đổi cơ sở
  const [courtsState, setCourtsState] = useState(null) // { facilityId, items, error }
  const [bookingsState, setBookingsState] = useState(null) // { facilityId, items, error }
  const [todayStats, setTodayStats] = useState(null) // { facilityId, data }
  const [checkingIn, setCheckingIn] = useState('')

  // Đồng hồ cho trạng thái sân / "còn X phút"; có đơn mới, quay lại tab → tải lại
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  useLiveRefresh(() => setLiveKey((value) => value + 1), { enabled: !!facilityId })

  useEffect(() => {
    if (!facilityId) return
    let cancelled = false
    getCourts(facilityId)
      .then((items) => !cancelled && setCourtsState({ facilityId, items: items || [] }))
      .catch((error) => !cancelled && setCourtsState({ facilityId, items: [], error: error.message }))
    getOwnerBookings({ facilityId, date: todayVN(), page: 1, pageSize: 100 })
      .then(({ items }) => {
        if (cancelled) return
        const list = items
          .filter((item) => ['PAID', 'CHECKED_IN'].includes(status(item)))
          .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
        setBookingsState({ facilityId, items: list })
      })
      .catch((error) => !cancelled && setBookingsState({ facilityId, items: [], error: error.message }))
    getOwnerDashboard({ facilityId, from: todayVN(), to: todayVN() })
      .then((data) => !cancelled && setTodayStats({ facilityId, data }))
      .catch(() => !cancelled && setTodayStats({ facilityId, data: null }))
    return () => { cancelled = true }
  }, [facilityId, liveKey])

  const courts = courtsState?.facilityId === facilityId ? courtsState : null
  const bookings = bookingsState?.facilityId === facilityId ? bookingsState : null
  const stats = todayStats?.facilityId === facilityId ? todayStats.data : null
  const todayList = bookings?.items || []

  const handleCheckIn = async (booking) => {
    setCheckingIn(booking.bookingId)
    try {
      const { message } = await checkInBooking(booking.bookingId)
      toast.success(message || `Đã check-in cho ${customerOf(booking)}.`)
      setLiveKey((value) => value + 1)
    } catch (error) {
      toast.error(error.message || 'Không check-in được. Vui lòng thử lại.')
    } finally {
      setCheckingIn('')
    }
  }

  if (!layoutLoading && !facilityId) {
    return (
      <div className="snx-page">
        <NoFacilityState what="nhận khách đặt sân" />
      </div>
    )
  }

  // Khách chưa check-in, ca chưa kết thúc
  const upcoming = todayList.filter((b) => !isCheckedIn(b) && new Date(b.endTime) > now)
  const nextGuest = upcoming.find((b) => new Date(b.startTime) > now)
  const firstGuest = upcoming[0]

  const byCourt = (courtId) => todayList.filter((b) => String(b.courtId) === String(courtId))
  const courtCards = (courts?.items || []).map((court) => ({ court, state: courtState(court, byCourt(court.id), now) }))
  const count = (kinds) => courtCards.filter((item) => kinds.includes(item.state.kind)).length

  // Việc cần để ý: chỉ hiện mục có số > 0
  const pendingFacilities = (facilities || []).filter((item) => item.approvalStatus === 'PENDING')
  const rejectedFacilities = (facilities || []).filter((item) => item.approvalStatus === 'REJECTED')
  const overdue = todayList.filter((b) => !isCheckedIn(b) && new Date(b.startTime) <= now && new Date(b.endTime) > now)
  const attention = [
    stats?.openReports > 0 && {
      key: 'reports', to: '/owner/reports', icon: 'report', tone: 'red',
      title: `${stats.openReports} khiếu nại đang chờ bạn phản hồi`, desc: 'Quá hạn phản hồi, sân sẽ bị tạm ngưng nhận khách',
    },
    overdue.length > 0 && {
      key: 'overdue', to: '/owner/check-qr', icon: 'schedule', tone: 'amber',
      title: `${overdue.length} ca đã bắt đầu nhưng khách chưa check-in`, desc: 'Quét mã hoặc bấm "Khách đã đến" khi khách tới',
    },
    rejectedFacilities.length > 0 && {
      key: 'rejected', to: '/owner/facilities', icon: 'block', tone: 'red',
      title: `${rejectedFacilities.length} cơ sở bị từ chối duyệt`, desc: rejectedFacilities.map((item) => item.name).join(', '),
    },
    pendingFacilities.length > 0 && {
      key: 'pending', to: '/owner/facilities', icon: 'hourglass_top', tone: 'amber',
      title: `${pendingFacilities.length} cơ sở đang chờ admin duyệt`, desc: pendingFacilities.map((item) => item.name).join(', '),
    },
    count(['off']) > 0 && {
      key: 'off', to: '/owner/courts', icon: 'build', tone: 'grey',
      title: `${count(['off'])} sân đang tạm ngưng`, desc: 'Mở lại khi bảo trì xong để nhận khách',
    },
  ].filter(Boolean)

  // Khung giờ của lịch cả ngày: từ đơn sớm nhất tới đơn muộn nhất (gồm giờ hiện tại), mặc định 6h–22h
  const nowHours = dayHours(now)
  const startHour = Math.max(0, Math.min(6, Math.floor(nowHours), ...todayList.map((b) => Math.floor(dayHours(b.startTime)))))
  const endHour = Math.min(24, Math.max(22, Math.ceil(nowHours), ...todayList.map((b) => Math.ceil(dayHours(b.endTime) || 24))))
  const span = endHour - startHour
  const pct = (hours) => `${((hours - startHour) / span) * 100}%`
  const hourMarks = Array.from({ length: Math.floor(span / 2) + 1 }, (_, i) => startHour + i * 2)

  const sportCount = {}
  for (const court of courts?.items || []) {
    const key = categoryToSportKey(court.categoryName)
    if (key) sportCount[key] = (sportCount[key] || 0) + 1
  }
  const mainSport = Object.keys(sportCount).sort((a, b) => sportCount[b] - sportCount[a]).find((key) => HERO_IMG[key])
  const heroImage = HERO_IMG[mainSport] || '/sports-bg.jpg'
  const dateLine = new Intl.DateTimeFormat('vi-VN', { timeZone: VN_TIME_ZONE, weekday: 'long', day: '2-digit', month: '2-digit' }).format(new Date(now))
  const ownerName = profile?.fullName || ''

  return (
    <div className="snx-page oh-page">
      {/* Hero tràn mép: ảnh theo môn chính của cơ sở, lời chào + tóm tắt, khách tiếp theo, lối tắt có ảnh */}
      <section className="oh-hero" aria-label="Lời chào">
        <img className="oh-hero-photo" src={heroImage} alt="" />
        <div className="oh-hero-inner">
          <div className="oh-hero-copy">
            <span className="oh-hero-eyebrow">{dateLine.charAt(0).toUpperCase() + dateLine.slice(1)} · {toClock(now)}</span>
            <h1>{greeting(now)}{ownerName ? ',' : ''}{ownerName && <><br /><em>{ownerName}</em></>}</h1>
            <p className="oh-hero-sub">
              {bookings
                ? <>
                    Hôm nay {facility?.name ? <strong>{facility.name}</strong> : 'sân bạn'} có <strong>{todayList.length} lượt đặt</strong>, còn <strong>{upcoming.length} khách</strong> sắp đến.
                    {nextGuest ? <> Khách tiếp theo vào lúc <strong>{toClock(nextGuest.startTime)}</strong>.</> : ''}
                  </>
                : 'Đang tải lịch hôm nay…'}
            </p>
            <div className="oh-hero-actions">
              <Link to="/owner/check-qr" className="oh-btn oh-btn--light">
                <span className="material-symbols-outlined" aria-hidden="true">qr_code_scanner</span>
                Quét mã khách
              </Link>
              <Link to="/owner/schedule" className="oh-btn oh-btn--ghost">
                <span className="material-symbols-outlined" aria-hidden="true">person_add</span>
                Khách đến chơi luôn
              </Link>
            </div>
          </div>

          {/* Khách tiếp theo: thẻ kính mờ, check-in tay ngay tại đây */}
          {firstGuest && (
            <div className="oh-hero-next" aria-label="Khách tiếp theo">
              <span className="oh-hero-next-label">
                {new Date(firstGuest.startTime) <= now ? 'Đã tới giờ, chưa check-in' : `Khách tiếp theo · ${untilText(new Date(firstGuest.startTime) - now)}`}
              </span>
              <strong className="oh-hero-next-time">{toClock(firstGuest.startTime)} – {toClock(firstGuest.endTime)}</strong>
              <span className="oh-hero-next-name">{customerOf(firstGuest)}{firstGuest.isWalkIn ? ' (vãng lai)' : ''}</span>
              <span className="oh-hero-next-meta">{firstGuest.courtName}{firstGuest.sportName ? ` · ${firstGuest.sportName}` : ''}</span>
              <div className="oh-hero-next-actions">
                <button type="button" className="oh-btn oh-btn--light" disabled={checkingIn === firstGuest.bookingId} onClick={() => handleCheckIn(firstGuest)}>
                  {checkingIn === firstGuest.bookingId ? 'Đang check-in…' : 'Khách đã đến'}
                </button>
                {firstGuest.customerPhone && (
                  <a href={`tel:${firstGuest.customerPhone}`} className="oh-btn oh-btn--ghost oh-btn--icon" aria-label={`Gọi ${customerOf(firstGuest)}, số ${firstGuest.customerPhone}`}>
                    <span className="material-symbols-outlined" aria-hidden="true">call</span>
                  </a>
                )}
              </div>
            </div>
          )}

          <nav className="oh-quick" aria-label="Lối tắt">
            {QUICK_LINKS.map((q) => (
              <Link key={q.to} className="oh-quick-card" to={q.to}>
                <img className="oh-quick-photo" src={q.img} alt="" loading="lazy" />
                <span className="oh-quick-body">
                  <span className="oh-quick-head">
                    <span className="oh-quick-icon material-symbols-outlined" aria-hidden="true">{q.icon}</span>
                    <span className="oh-quick-title">{q.title}</span>
                    <span className="oh-quick-arrow material-symbols-outlined" aria-hidden="true">arrow_outward</span>
                  </span>
                  <span className="oh-quick-desc">{q.desc}</span>
                </span>
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <div className="oh-wrap">
        <div className="oh-grid">
          {/* Tình trạng từng sân lúc này */}
          <section className="oh-section" aria-labelledby="oh-courts-title">
            <div className="oh-section-head">
              <h2 id="oh-courts-title">Các sân lúc này</h2>
              {courts && courtCards.length > 0 && (
                <p className="oh-section-meta">
                  {count(['playing', 'waiting'])} đang có ca · {count(['free', 'soon'])} trống{count(['off']) ? ` · ${count(['off'])} tạm ngưng` : ''}
                </p>
              )}
            </div>
            {!courts && <p className="oh-muted">Đang tải danh sách sân…</p>}
            {courts?.error && <p className="oh-error">Không tải được danh sách sân: {courts.error}</p>}
            {courts && !courts.error && courtCards.length === 0 && (
              <p className="oh-muted">Cơ sở chưa có sân nào. <Link to="/owner/courts" className="oh-link">Thêm sân</Link></p>
            )}
            {courtCards.length > 0 && (
              <ul className="oh-courts">
                {courtCards.map(({ court, state }) => (
                  <li key={court.id} className={`oh-court oh-court--${state.kind}`}>
                    <div className="oh-court-top">
                      <span className="oh-court-name">{court.name}</span>
                      <span className="oh-chip"><span className="oh-dot" aria-hidden="true" />{state.label}</span>
                    </div>
                    <span className="oh-court-sport">{court.categoryName}</span>
                    <span className="oh-court-title">{state.title}</span>
                    <span className="oh-court-note">{state.note}</span>
                    {state.progress !== undefined && (
                      <span className="oh-progress" role="progressbar" aria-label={`Ca của ${court.name}`} aria-valuenow={Math.round(state.progress)} aria-valuemin={0} aria-valuemax={100}>
                        <span style={{ width: `${state.progress}%` }} />
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Các khách sắp đến sau khách tiếp theo (khách tiếp theo đã nằm trên hero) */}
          <section className="oh-section" aria-labelledby="oh-guests-title">
            <div className="oh-section-head">
              <h2 id="oh-guests-title">Khách sắp đến</h2>
              <Link to="/owner/bookings" className="oh-link">Tất cả đơn</Link>
            </div>
            {!bookings && <p className="oh-muted">Đang tải…</p>}
            {bookings?.error && <p className="oh-error">Không tải được đơn hôm nay: {bookings.error}</p>}
            {bookings && !bookings.error && upcoming.length === 0 && (
              <p className="oh-muted">Không còn khách nào chờ check-in hôm nay.</p>
            )}
            {bookings && !bookings.error && upcoming.length === 1 && (
              <p className="oh-muted">Chỉ còn khách tiếp theo ở phía trên.</p>
            )}
            <ul className="oh-guest-list">
              {upcoming.slice(1, UPCOMING_LIMIT + 1).map((booking) => {
                const name = customerOf(booking)
                const started = new Date(booking.startTime) <= now
                return (
                  <li key={booking.bookingId} className="oh-guest">
                    <span className="oh-avatar" aria-hidden="true">{name.trim().charAt(0).toUpperCase()}</span>
                    <div className="oh-guest-info">
                      <span className="oh-guest-name">{name}{booking.isWalkIn ? ' (vãng lai)' : ''}</span>
                      <span className="oh-guest-meta">{booking.courtName} · {toClock(booking.startTime)} – {toClock(booking.endTime)}</span>
                    </div>
                    <span className={`oh-guest-when${started ? ' is-late' : ''}`}>
                      {started ? 'Đã tới giờ' : untilText(new Date(booking.startTime) - now)}
                    </span>
                  </li>
                )
              })}
            </ul>
            {upcoming.length > UPCOMING_LIMIT + 1 && (
              <Link to="/owner/bookings" className="oh-link oh-more">Còn {upcoming.length - UPCOMING_LIMIT - 1} khách khác</Link>
            )}
          </section>
        </div>

        {/* Việc cần để ý */}
        {attention.length > 0 && (
          <section className="oh-section" aria-labelledby="oh-attention-title">
            <div className="oh-section-head">
              <h2 id="oh-attention-title">Cần bạn để ý</h2>
            </div>
            <ul className="oh-attention">
              {attention.map((item) => (
                <li key={item.key}>
                  <Link to={item.to} className={`oh-notice oh-notice--${item.tone}`}>
                    <span className="material-symbols-outlined" aria-hidden="true">{item.icon}</span>
                    <span>
                      <span className="oh-notice-title">{item.title}</span>
                      <span className="oh-notice-desc">{item.desc}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Lịch cả ngày theo từng sân */}
        {courtCards.length > 0 && bookings && !bookings.error && (
          <section className="oh-section" aria-labelledby="oh-day-title">
            <div className="oh-section-head">
              <h2 id="oh-day-title">Lịch cả ngày</h2>
              <div className="oh-legend">
                <span><i className="oh-key oh-key--in" />Khách đã đến</span>
                <span><i className="oh-key oh-key--paid" />Chưa check-in</span>
                <Link to="/owner/schedule" className="oh-link">Mở lịch đầy đủ</Link>
              </div>
            </div>
            {/* Nền trắng đặc để lịch nổi trên ảnh nền; vạch chia từng giờ theo --oh-span */}
            <div className="oh-day-panel">
            <div className="oh-day-scroll">
              <div className="oh-day" style={{ '--oh-span': span }}>
                <div className="oh-day-axis">
                  {hourMarks.map((h) => (
                    <span key={h} style={{ left: pct(h) }}>{String(h).padStart(2, '0')}:00</span>
                  ))}
                </div>
                {courtCards.map(({ court }) => (
                  <div key={court.id} className="oh-day-row">
                    <span className="oh-day-court">{court.name}</span>
                    <div className="oh-day-track">
                      {byCourt(court.id).map((b) => {
                        const from = Math.max(startHour, dayHours(b.startTime))
                        const to = Math.min(endHour, dayHours(b.endTime) || 24)
                        return (
                          <span
                            key={b.bookingId}
                            className={`oh-bar${isCheckedIn(b) ? ' oh-bar--in' : ''}`}
                            style={{ left: pct(from), width: `${((to - from) / span) * 100}%` }}
                            title={`${customerOf(b)} · ${toClock(b.startTime)} – ${toClock(b.endTime)}`}
                          >
                            <strong>{customerOf(b)}</strong>
                            <span className="oh-bar-time"> · {toClock(b.startTime)} – {toClock(b.endTime)}</span>
                          </span>
                        )
                      })}
                    </div>
                  </div>
                ))}
                {nowHours >= startHour && nowHours <= endHour && (
                  <span className="oh-now" style={{ left: `calc(var(--oh-court-col) + (100% - var(--oh-court-col)) * ${(nowHours - startHour) / span})` }} aria-hidden="true">
                    <span className="oh-now-label">{toClock(now)}</span>
                  </span>
                )}
              </div>
            </div>
            </div>
          </section>
        )}

        {/* Tiền hôm nay + số dư ví; số liệu theo kỳ ở trang Thống kê */}
        <section className="oh-money">
          <p>
            {stats ? <>Giá trị đơn hôm nay <strong>{formatPoints(stats.totalRevenue)}</strong></> : 'Chưa tải được số liệu hôm nay'}
            {wallet ? <> · ví đang có <strong>{formatPoints(wallet.availableBalance ?? wallet.balance)}</strong> có thể rút</> : ''}
          </p>
          <Link to="/owner/statistics" className="oh-link">
            Xem thống kê kinh doanh
            <span className="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
          </Link>
        </section>
      </div>
    </div>
  )
}
