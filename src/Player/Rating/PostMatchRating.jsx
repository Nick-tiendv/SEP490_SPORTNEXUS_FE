import { useState, useEffect } from 'react'
import { uid } from '../../utils/ids.js'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import apiClient from '../../api/apiClient.js'
import { rateFairPlay } from '../../api/player/lfgApi.js'
import { SKILL_VERDICTS, submitSkillFeedback } from '../../api/player/ratingApi.js'
import ReportModal from '../../components/common/ReportModal.jsx'
import MyGivenRatings from './MyGivenRatings.jsx'
import {
  normalizeFairPlayReasons,
  isOtherFairPlayReason,
  hasTextLetters,
  validateFairPlayRating,
} from './fairPlayReasons.js'
import { getPendingFairPlayRatings } from '../../api/player/reviewApi.js'
import { getMyBookings } from '../../api/player/bookingApi.js'
import FacilityReviewAction from './FacilityReviewAction.jsx'

// Lấy danh sách lý do bắt buộc khi chấm Fair Play 1 - 2 sao: GET /api/v1/reviews/fair-play/reasons
async function fetchFairPlayReasons() {
  const response = await apiClient.get('/api/v1/reviews/fair-play/reasons')
  return normalizeFairPlayReasons(response?.data)
}

const fmtTime = (v) => (v ? new Date(v).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '')
const fmtDate = (v) => (v ? new Date(v).toLocaleDateString('vi-VN') : '')

// Đơn đặt sân đã check-in (CHECKED_IN, hoặc COMPLETED), mới nhất trước, tối đa 10 đơn: mỗi đơn là 1 lượt chơi đánh giá được.
const PLAYED_BOOKING_STATUSES = ['CHECKEDIN', 'COMPLETED'] // so khớp sau khi bỏ dấu _ (CHECKED_IN / CheckedIn)
async function loadPlayedBookings() {
  return (await getMyBookings())
    .filter((booking) => PLAYED_BOOKING_STATUSES.includes(String(booking.bookingStatus || booking.status || '').toUpperCase().replace(/[^A-Z]/g, '')))
    .sort((a, b) => new Date(b.startTime || 0) - new Date(a.startTime || 0))
    .slice(0, 10)
    .map((booking) => ({ bookingId: booking.bookingId || booking.id, facilityName: booking.facilityName, courtName: booking.courtName, startTime: booking.startTime }))
    .filter((item) => item.bookingId)
}

function PostMatchRating() {
  const navigate = useNavigate()

  // Toast thông báo
  const [toastMessage, setToastMessage] = useState(null)
  const [isSubmittingRating, setIsSubmittingRating] = useState(false)
  const triggerToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3500)
  }

  /* ------------------- Trận chờ chấm Fair Play (GET /api/v1/fair-play/pending-ratings) ------------------- */
  // Chỉ những trận mình đã check-in, còn trong hạn đánh giá và còn người cùng check-in chưa được mình chấm
  const [pendingRatings, setPendingRatings] = useState([])
  const [loadingPending, setLoadingPending] = useState(true)
  const [searchParams] = useSearchParams()
  // Mở từ trang Check-in QR: ?contextId= chọn sẵn trận đó
  const [selectedContextId, setSelectedContextId] = useState(() => searchParams.get('contextId'))

  useEffect(() => {
    let cancelled = false
    getPendingFairPlayRatings()
      .then((data) => !cancelled && setPendingRatings(Array.isArray(data) ? data : []))
      .catch((err) => !cancelled && triggerToast(`⚠️ ${err?.message || 'Không tải được danh sách trận chờ đánh giá.'}`))
      .finally(() => !cancelled && setLoadingPending(false))
    return () => { cancelled = true }
  }, [])

  const selectedMatch = pendingRatings.find((m) => m.contextId === selectedContextId) || pendingRatings[0] || null
  // Trận giải (contextId = matchId của giải, chấm trong 72 giờ): BE chưa ghi rõ contextType nên nhận cả TOURNAMENT / MATCH
  const isTournamentMatch = /TOURNAMENT|MATCH/i.test(String(selectedMatch?.contextType || ''))
  const checkoutSession = selectedMatch
    ? {
        contextId: selectedMatch.contextId,
        facilityId: selectedMatch.facilityId,
        courtName: [selectedMatch.facilityName, selectedMatch.courtName].filter(Boolean).join(' - '),
        courtId: selectedMatch.sportName || (selectedMatch.contextType === 'LFG' ? 'Kèo LFG' : isTournamentMatch ? 'Trận giải' : 'Đặt sân'),
        checkInTime: `${fmtTime(selectedMatch.startTime)} - ${fmtTime(selectedMatch.endTime)}, ${fmtDate(selectedMatch.startTime)}`,
        checkOutTime: `${fmtTime(selectedMatch.endTime)}; hạn chấm ${fmtTime(selectedMatch.ratingDeadline)} ${fmtDate(selectedMatch.ratingDeadline)}`,
      }
    : null
  const coPlayers = (selectedMatch?.players || []).map((u) => ({
    id: u.userId,
    userId: u.userId,
    name: u.fullName,
    avatar: u.avatarUrl,
    role: selectedMatch.contextType === 'LFG' ? 'Thành viên kèo LFG' : isTournamentMatch ? 'Người thi đấu cùng trận giải' : 'Người góp tiền cùng sân',
  }))

  const [selectedPlayerId, setSelectedPlayerId] = useState(null)
  const [reviewedPlayers, setReviewedPlayers] = useState([])

  // Đánh giá: Chấm điểm sao (1 đến 5 sao) & Lý do bắt buộc khi chấm 1 - 2 sao
  const [rating, setRating] = useState(5)
  const [fairPlayReasons, setFairPlayReasons] = useState([])
  const [loadingReasons, setLoadingReasons] = useState(true)
  const [reasonsError, setReasonsError] = useState('')
  const [selectedReasonId, setSelectedReasonId] = useState(null)

  const handleRetryReasons = async () => {
    setLoadingReasons(true)
    setReasonsError('')
    try {
      const list = await fetchFairPlayReasons()
      setFairPlayReasons(list)
    } catch (err) {
      setFairPlayReasons([])
      setReasonsError(err?.message || 'Không tải được danh sách lý do đánh giá 1 - 2 sao.')
    } finally {
      setLoadingReasons(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    fetchFairPlayReasons()
      .then((list) => {
        if (!cancelled) {
          setFairPlayReasons(list)
          setReasonsError('')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFairPlayReasons([])
          setReasonsError(err?.message || 'Không tải được danh sách lý do đánh giá 1 - 2 sao.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingReasons(false)
      })
    return () => { cancelled = true }
  }, [])

  const handleSelectStar = (star) => {
    setRating(star)
    if (star > 2) setSelectedReasonId(null)
  }

  // Đánh giá trình độ thật so với Elo (không bắt buộc): LOWER | ACCURATE | HIGHER
  const [skillVerdict, setSkillVerdict] = useState('')
  // Báo cáo người chơi (bùng kèo, phi thể thao, khai gian trình độ…)
  const [reportingPlayer, setReportingPlayer] = useState(null)
  const [hoverRating, setHoverRating] = useState(0)

  // Đánh giá: Hình thức viết nhận xét (bắt buộc)
  const [writtenReview, setWrittenReview] = useState('')

  // Đánh giá đã gửi trong phiên làm việc này
  const [submittedReviews, setSubmittedReviews] = useState([])

  /* ------------------- Tab Switcher: Người chơi (Fair Play) vs Cơ sở (Facility) ------------------- */
  const [activeRatingTab, setActiveRatingTab] = useState('player') // 'player' | 'facility'

  /* ------------------- Đánh giá sân theo từng lượt chơi ------------------- */
  // Đơn đặt sân đã check-in (GET /bookings/my-bookings); mỗi đơn có nút đánh giá riêng (FacilityReviewAction).
  const [playedBookings, setPlayedBookings] = useState(null) // null = đang tải
  useEffect(() => {
    let cancelled = false
    loadPlayedBookings()
      .then((list) => !cancelled && setPlayedBookings(list))
      .catch(() => !cancelled && setPlayedBookings([]))
    return () => { cancelled = true }
  }, [])

  // Chọn trận từ danh sách Pending Ratings
  const handleSelectPendingRating = (item) => {
    if (!item) return
    setSelectedContextId(item.contextId)
    setSelectedPlayerId(null)
    setSelectedReasonId(null)
    triggerToast(`Đã chọn trận: ${item.facilityName || ''} ${item.courtName || ''} để chấm điểm!`)
  }

  const isEligibleToRate = Boolean(selectedMatch)
  // Khung "Trạng thái check-in": trận chờ chấm Fair Play, hoặc đơn đặt sân đã check-in gần nhất.
  const latestCheckedIn = playedBookings?.[0] || null
  const hasCheckedIn = isEligibleToRate || Boolean(latestCheckedIn)
  const checkInStatusText = isEligibleToRate
    ? `Đã check-in (${checkoutSession.checkInTime}) • Hợp lệ để đánh giá`
    : latestCheckedIn
      ? `Đã check-in (${[latestCheckedIn.courtName, latestCheckedIn.startTime && `${fmtTime(latestCheckedIn.startTime)} ${fmtDate(latestCheckedIn.startTime)}`].filter(Boolean).join(' • ')}) • Chưa có bạn chơi để chấm`
      : playedBookings === null
        ? 'Đang kiểm tra check-in…'
        : 'Chưa check-in • Đang khóa đánh giá'
  const selectedPlayer = coPlayers.find((p) => p.id === selectedPlayerId) || coPlayers[0] || { name: '', role: '' }
  const isAlreadyReviewed = reviewedPlayers.includes(`${selectedMatch?.contextId}:${selectedPlayer.id}`)
  const isLowRating = rating === 1 || rating === 2
  const selectedReasonObj =
    isLowRating && selectedReasonId != null && selectedReasonId !== ''
      ? fairPlayReasons.find((r) => String(r.id) === String(selectedReasonId)) || null
      : null
  const isOtherReasonSelected =
    isLowRating && (isOtherFairPlayReason(selectedReasonObj) || String(selectedReasonId || '').trim() === '4')
  const ratingValidation = validateFairPlayRating({
    score: rating,
    reasonId: selectedReasonId,
    reasons: fairPlayReasons,
    comment: writtenReview,
  })
  const canSubmitRating = ratingValidation.valid && !isSubmittingRating

  // Quick suggestion tags để chèn vào phần viết nhận xét
  const quickTags = [
    'Thái độ rất fairplay & hòa nhã 🤝',
    'Kỹ thuật tốt, di chuyển bọc lót xuất sắc 🏸',
    'Đúng giờ và chia tiền sân nhanh chóng ⏱️',
    'Phối hợp ăn ý, tinh thần đồng đội cao ✨',
    'Giao lưu vui vẻ, tôn trọng quyết định trọng tài 🏆',
  ]

  const handleAddTag = (tag) => {
    setWrittenReview((prev) => {
      if (!prev.trim()) return tag
      return `${prev}. ${tag}`
    })
  }

  // Gửi đánh giá Fair Play: POST /api/v1/reviews/fair-play
  const handleSubmitRating = async (e) => {
    e.preventDefault()
    if (!isEligibleToRate || !selectedPlayer.id) {
      triggerToast('⚠️ Chỉ được đánh giá người đã cùng check-in trong trận còn hạn chấm điểm!')
      return
    }
    const validation = validateFairPlayRating({
      score: rating,
      reasonId: selectedReasonId,
      reasons: fairPlayReasons,
      comment: writtenReview,
    })
    if (!validation.valid) {
      triggerToast(`⚠️ ${validation.error}`)
      return
    }
    if (isAlreadyReviewed) {
      triggerToast('⚠️ Mỗi người chỉ được chấm Fair Play 1 lần cho 1 người trong 1 trận!')
      return
    }

    setIsSubmittingRating(true)
    try {
      await rateFairPlay({
        revieweeId: selectedPlayer.userId,
        contextId: selectedMatch.contextId,
        score: rating,
        comment: validation.comment,
        ...(validation.reasonId != null ? { reasonId: validation.reasonId } : {}),
      })
    } catch (apiErr) {
      triggerToast(`⚠️ ${apiErr?.message || 'Không gửi được đánh giá.'}`)
      setIsSubmittingRating(false)
      return
    }
    // POST /api/v1/ratings/feedback (trong 72 giờ sau trận). Lỗi ở bước này không làm hỏng đánh giá Fair Play đã gửi.
    let skillNote = ''
    if (skillVerdict) {
      try {
        await submitSkillFeedback({ revieweeId: selectedPlayer.userId, contextId: selectedMatch.contextId, verdict: skillVerdict })
        skillNote = ' và đánh giá trình độ'
      } catch (skillErr) {
        triggerToast(`ℹ️ Đánh giá trình độ chưa được ghi nhận: ${skillErr?.message || 'lỗi không xác định'}`)
      }
    }
    setIsSubmittingRating(false)
    setSkillVerdict('')

    setSubmittedReviews((prev) => [
      {
        id: uid('review'),
        author: 'Bạn',
        targetPlayer: selectedPlayer.name,
        coPlayerRole: selectedPlayer.role,
        avatarInitial: selectedPlayer.name.slice(0, 2).toUpperCase(),
        avatarBg: '#DCFCE7',
        avatarColor: '#15803D',
        matchType: checkoutSession.courtId,
        court: checkoutSession.courtName,
        time: 'Vừa xong',
        rating,
        reasonLabel: selectedReasonObj?.label || null,
        content: validation.comment,
        verifiedCheckout: true,
      },
      ...prev,
    ])
    setReviewedPlayers((prev) => [...prev, `${selectedMatch.contextId}:${selectedPlayer.id}`])
    setWrittenReview('')
    setSelectedReasonId(null)
    setRating(5)
    triggerToast(`🎉 Đã chấm Fair Play ${rating} sao${skillNote} cho ${selectedPlayer.name}!`)
  }

  // Diễn giải ý nghĩa số sao
  const getStarLabel = (stars) => {
    switch (stars) {
      case 1:
        return '1 sao: Cần cải thiện (Chưa đúng giờ / Thái độ chưa tốt)'
      case 2:
        return '2 sao: Tạm được (Cần nâng cao tinh thần fairplay)'
      case 3:
        return '3 sao: Khá tốt (Chơi đúng luật, giao lưu hòa đồng)'
      case 4:
        return '4 sao: Rất tốt (Kỹ năng ổn định, tinh thần thể thao cao)'
      case 5:
        return '5 sao: Xuất sắc & Fairplay (Tuyệt vời, sẵn sàng tái đấu)'
      default:
        return ''
    }
  }

  const isWarningToast = typeof toastMessage === 'string' && toastMessage.startsWith('⚠️')

  return (
    <div className="snx-page">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role={isWarningToast ? 'alert' : 'status'}
          style={{
            position: 'fixed',
            top: '76px',
            right: '32px',
            zIndex: 9999,
            background: isWarningToast ? '#991B1B' : '#065F46',
            color: '#ffffff',
            padding: '12px 20px',
            borderRadius: '12px',
            boxShadow: isWarningToast ? '0 8px 24px rgba(153, 27, 27, 0.35)' : '0 8px 24px rgba(6, 95, 70, 0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '13.5px',
            fontWeight: 700,
            animation: 'fadeIn 0.25s ease-out',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '20px', color: isWarningToast ? '#FCA5A5' : '#86EFAC' }}>
            {isWarningToast ? 'error' : 'check_circle'}
          </span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Breadcrumb & Navigation */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#64748B' }}>
          <Link to="/dashboard" style={{ color: '#15803D', textDecoration: 'none', fontWeight: 600 }}>
            Dashboard
          </Link>
          <span>/</span>
          <Link to="/check-in" style={{ color: '#15803D', textDecoration: 'none', fontWeight: 600 }}>
            Check-in & Check-out QR
          </Link>
          <span>/</span>
          <span style={{ color: '#1E293B', fontWeight: 700 }}>Đánh Giá Người Chơi Sau Trận</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Link
            to="/profile"
            style={{
              padding: '8px 16px',
              borderRadius: '10px',
              background: '#ffffff',
              border: '1px solid #E2E8F0',
              color: '#334155',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px', color: '#15803D' }}>
              person
            </span>
            Xem Đánh Giá Trên Profile
          </Link>
        </div>
      </div>

      {/* Header Banner */}
      <div className="snx-page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <span className="snx-page-eyebrow">
              HỆ THỐNG FAIRPLAY SPORTNEXUS
            </span>
            <span style={{ fontSize: '12px', color: '#6B7280', fontWeight: 600 }}>
              {checkoutSession ? `${checkoutSession.courtName} • ${checkoutSession.checkInTime}` : 'Chưa có trận chờ đánh giá'}
            </span>
          </div>
          <h1 className="snx-page-title">
            Đánh Giá Sau Trận Đấu Cho Người Chơi Cùng Sân
          </h1>
          <p className="snx-page-subtitle">
            Quy định: Người chơi chỉ được phép đánh giá bằng hình thức <strong>viết nhận xét</strong> và{' '}
            <strong>chấm điểm sao</strong> cho người chơi cùng sân sau khi <strong style={{ color: '#15803D' }}>check-in thành công</strong>.
          </p>
        </div>

        {/* Trạng thái check-in: có trận chờ chấm Fair Play, hoặc có đơn đã check-in (kể cả khi không có ai để chấm) */}
        <div
          style={{
            background: hasCheckedIn ? '#F0FDF4' : '#FEF2F2',
            border: hasCheckedIn ? '1px solid #BBF7D0' : '1px solid #FECACA',
            borderRadius: '14px',
            padding: '12px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span
            className="material-symbols-outlined"
            style={{
              fontSize: '22px',
              color: hasCheckedIn ? '#15803D' : '#DC2626',
            }}
          >
            {hasCheckedIn ? 'verified' : 'lock_clock'}
          </span>
          <div>
            <div
              style={{
                fontSize: '10.5px',
                fontWeight: 800,
                color: hasCheckedIn ? '#166534' : '#991B1B',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              TRẠNG THÁI CHECK-IN
            </div>
            <div
              style={{
                fontSize: '13px',
                fontWeight: 800,
                color: hasCheckedIn ? '#15803D' : '#DC2626',
              }}
            >
              {checkInStatusText}
            </div>
          </div>
        </div>
      </div>

      {/* ===================== BANNER: TRẬN ĐẤU ĐANG CHỜ CHẤM FAIR PLAY (GET /api/v1/fair-play/pending-ratings) ===================== */}
      {loadingPending && (
        <p style={{ margin: '0 0 12px', fontSize: 13, color: '#6B7280' }}>Đang tải các trận chờ chấm Fair Play…</p>
      )}
      {pendingRatings.length > 0 && (
        <div
          style={{
            background: 'linear-gradient(135deg, #ECFDF5 0%, #F0FDF4 100%)',
            border: '1.5px solid #86EFAC',
            borderRadius: '16px',
            padding: '16px 20px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: '#15803D',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '22px' }}>
                sports_score
              </span>
            </div>
            <div>
              <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#14532D' }}>
                Bạn có {pendingRatings.length} trận đấu đang chờ chấm điểm Fair Play!
              </div>
              <div style={{ fontSize: '12px', color: '#166534' }}>
                Chọn trận để chấm điểm người chơi đã cùng check-in. Hoàn thành đánh giá giúp nâng cao uy tín thể thao cộng đồng.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {pendingRatings.slice(0, 4).map((item, idx) => (
              <button
                key={item.contextId || idx}
                type="button"
                onClick={() => handleSelectPendingRating(item)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '10px',
                  background: '#ffffff',
                  border: '1px solid #86EFAC',
                  color: '#15803D',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <span>{[item.courtName || item.facilityName || `Trận #${idx + 1}`, fmtTime(item.startTime)].filter(Boolean).join(' • ')}</span>
                <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
                  arrow_forward
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ===================== TAB CHUYỂN ĐỔI: NGƯỜI CHƠI VS CƠ SỞ ===================== */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '20px',
          borderBottom: '1px solid #E2E8F0',
          paddingBottom: '12px',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveRatingTab('player')}
          style={{
            padding: '10px 20px',
            borderRadius: '12px',
            background: activeRatingTab === 'player' ? '#15803D' : '#ffffff',
            color: activeRatingTab === 'player' ? '#ffffff' : '#4B5563',
            border: activeRatingTab === 'player' ? 'none' : '1px solid #E2E8F0',
            fontWeight: 800,
            fontSize: '13.5px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.15s ease',
            boxShadow: activeRatingTab === 'player' ? '0 4px 12px rgba(21, 128, 61, 0.25)' : 'none',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
            sports_handball
          </span>
          Đánh Giá Bạn Chơi Cùng Sân (Fair Play)
        </button>

        <button
          type="button"
          onClick={() => setActiveRatingTab('facility')}
          style={{
            padding: '10px 20px',
            borderRadius: '12px',
            background: activeRatingTab === 'facility' ? '#15803D' : '#ffffff',
            color: activeRatingTab === 'facility' ? '#ffffff' : '#4B5563',
            border: activeRatingTab === 'facility' ? 'none' : '1px solid #E2E8F0',
            fontWeight: 800,
            fontSize: '13.5px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.15s ease',
            boxShadow: activeRatingTab === 'facility' ? '0 4px 12px rgba(21, 128, 61, 0.25)' : 'none',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
            stadium
          </span>
          Đánh Giá Chất Lượng Cơ Sở Sân Đấu
        </button>

        <button
          type="button"
          onClick={() => setActiveRatingTab('given')}
          style={{
            padding: '10px 20px',
            borderRadius: '12px',
            background: activeRatingTab === 'given' ? '#15803D' : '#ffffff',
            color: activeRatingTab === 'given' ? '#ffffff' : '#4B5563',
            border: activeRatingTab === 'given' ? 'none' : '1px solid #E2E8F0',
            fontWeight: 800,
            fontSize: '13.5px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.15s ease',
            boxShadow: activeRatingTab === 'given' ? '0 4px 12px rgba(21, 128, 61, 0.25)' : 'none',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
            history
          </span>
          Đánh Giá Tôi Đã Viết
        </button>
      </div>

      {/* ===================== TAB 3: ĐÁNH GIÁ FAIR PLAY TÔI ĐÃ VIẾT ===================== */}
      {activeRatingTab === 'given' && <MyGivenRatings />}

      {/* ===================== TAB 1: ĐÁNH GIÁ NGƯỜI CHƠI (FAIR PLAY) ===================== */}
      {activeRatingTab === 'player' && (
        <>
          {/* ===================== TRƯỜNG HỢP 1: CHƯA CHECK-IN ===================== */}
          {!isEligibleToRate && !loadingPending && (
        <div
          style={{
            background: '#ffffff',
            borderRadius: '24px',
            border: '1.5px dashed #CBD5E1',
            padding: '48px 32px',
            textAlign: 'center',
            maxWidth: '680px',
            margin: '0 auto',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
          }}
        >
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              background: '#FEF3C7',
              color: '#D97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 18px auto',
              boxShadow: '0 6px 18px rgba(217, 119, 6, 0.15)',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '38px' }}>
              lock_clock
            </span>
          </div>

          <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#1E293B', margin: '0 0 10px 0' }}>
            Tính Năng Đánh Giá Đang Được Khóa
          </h2>

          <p style={{ fontSize: '14.5px', color: '#64748B', lineHeight: 1.6, margin: '0 0 24px 0' }}>
            Theo quy định minh bạch của <strong>SportNexus</strong>, người chơi chỉ được phép đánh giá bằng hình thức{' '}
            <strong>viết nhận xét</strong> và <strong>chấm điểm sao</strong> cho bạn chơi cùng sân{' '}
            <span style={{ color: '#15803D', fontWeight: 700 }}>sau khi đã check-in thành công</span> vào sân đấu. Hiện bạn không có trận nào đang chờ chấm điểm.
          </p>

          <div
            style={{
              background: '#F8FAFC',
              borderRadius: '16px',
              border: '1px solid #E2E8F0',
              padding: '16px 20px',
              marginBottom: '28px',
              textAlign: 'left',
              fontSize: '13px',
              color: '#475569',
              lineHeight: 1.55,
            }}
          >
            <div style={{ fontWeight: 800, color: '#1E293B', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '18px', color: '#15803D' }}>
                info
              </span>
              Vì sao cần hoàn tất Check-in trước khi đánh giá?
            </div>
            <ul style={{ margin: 0, paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <li>Đảm bảo người chơi đã có mặt thực tế tại sân đấu (Quy định 2.7: Cả hai người phải đã check-in).</li>
              <li>Chống spam đánh giá ảo hoặc gian lận điểm danh tiếng Fair Play thể thao.</li>
              <li>Danh sách bạn chơi lấy từ những người đã cùng check-in; được chấm điểm trong 24 giờ tính từ giờ kết thúc ca (không tính theo lúc check-out).</li>
            </ul>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <Link
              to="/check-in"
              style={{
                padding: '12px 24px',
                borderRadius: '14px',
                background: '#15803D',
                color: '#ffffff',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '14px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(21, 128, 61, 0.25)',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
                qr_code_scanner
              </span>
              Đi Đến Trang Check-in QR
            </Link>

          </div>
        </div>
      )}

      {/* ===================== TRƯỜNG HỢP 2: ĐÃ CHECK-IN THÀNH CÔNG ===================== */}
      {isEligibleToRate && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(320px, 380px) 1fr',
            gap: '24px',
            alignItems: 'start',
          }}
        >
          {/* CỘT TRÁI: DANH SÁCH BẠN CHƠI CÙNG SÂN */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div
              style={{
                background: '#ffffff',
                borderRadius: '20px',
                border: '1px solid #E5E7EB',
                padding: '22px',
                boxShadow: '0 2px 14px rgba(0, 0, 0, 0.03)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#111827', margin: 0 }}>
                    Bạn Chơi Cùng Sân ({coPlayers.length})
                  </h3>
                  <div style={{ fontSize: '11.5px', color: '#6B7280', fontWeight: 500, marginTop: '2px' }}>
                    Đã cùng check-in • Chọn người để đánh giá
                  </div>
                </div>
                <span
                  style={{
                    background: '#DCFCE7',
                    color: '#15803D',
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: '8px',
                  }}
                >
                  ✓ Cùng sân đấu
                </span>
              </div>

              {/* Danh sách người chơi cùng sân */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {coPlayers.map((player) => {
                  const isSelected = player.id === selectedPlayer.id
                  const isReviewed = reviewedPlayers.includes(`${selectedMatch?.contextId}:${player.id}`)

                  return (
                    <div
                      key={player.id}
                      onClick={() => {
                        setSelectedPlayerId(player.id)
                        setSelectedReasonId(null)
                      }}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '14px',
                        background: isSelected ? '#F0FDF4' : '#F8FAFC',
                        border: isSelected ? '2px solid #16A34A' : '1px solid #E2E8F0',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '50%',
                            background: '#E2E8F0',
                            overflow: 'hidden',
                            position: 'relative',
                            flexShrink: 0,
                            border: isSelected ? '2px solid #16A34A' : '1px solid #CBD5E1',
                          }}
                        >
                          <img
                            src={
                              player.avatar ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(player.name)}&background=${player.isDoublesGuest ? 'FEF3C7&color=D97706' : 'DCFCE7&color=15803D'}`
                            }
                            alt={player.name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        </div>

                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '14px', fontWeight: 800, color: '#111827' }}>
                              {player.name}
                            </span>
                            {player.isDoublesGuest && (
                              <span
                                style={{
                                  background: '#FEF3C7',
                                  color: '#B45309',
                                  fontSize: '9.5px',
                                  fontWeight: 800,
                                  padding: '1px 5px',
                                  borderRadius: '4px',
                                  border: '1px solid #FDE68A',
                                }}
                              >
                                Đánh đôi
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 500 }}>
                            {player.isDoublesGuest
                              ? `${player.role} • Đi cùng ${player.representedBy}`
                              : `${player.role || 'Bạn chơi cùng sân'}${player.email ? ` • ${player.email.split('@')[0]}` : ''}`}
                          </div>
                        </div>
                      </div>

                      {/* Trạng thái đã đánh giá */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {isReviewed ? (
                          <span
                            style={{
                              background: '#DCFCE7',
                              color: '#15803D',
                              fontSize: '10.5px',
                              fontWeight: 700,
                              padding: '4px 8px',
                              borderRadius: '8px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>
                              check
                            </span>
                            Đã đánh giá
                          </span>
                        ) : (
                          <span
                            style={{
                              background: isSelected ? '#DCFCE7' : '#F1F5F9',
                              color: isSelected ? '#15803D' : '#64748B',
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '4px 10px',
                              borderRadius: '8px',
                            }}
                          >
                            {isSelected ? 'Đang chọn' : 'Đánh giá'}
                          </span>
                        )}

                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Hộp cam kết quy chuẩn */}
            <div
              style={{
                background: '#ECFDF5',
                borderRadius: '16px',
                border: '1px solid #A7F3D0',
                padding: '16px 18px',
                display: 'flex',
                gap: '12px',
                alignItems: 'flex-start',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '20px', color: '#059669', flexShrink: 0, marginTop: '2px' }}>
                policy
              </span>
              <div style={{ fontSize: '12px', color: '#065F46', lineHeight: 1.5 }}>
                <div style={{ fontWeight: 800, marginBottom: '2px' }}>Quy chuẩn đánh giá văn minh</div>
                Chỉ đánh giá khách quan dựa trên tinh thần thi đấu, sự trung thực và fairplay trong trận đấu vừa qua.
              </div>
            </div>
          </div>

          {/* CỘT PHẢI: FORM ĐÁNH GIÁ (CHẤM SAO + VIẾT NHẬN XÉT) */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '20px',
              border: '1px solid #E5E7EB',
              padding: '28px',
              boxShadow: '0 2px 14px rgba(0, 0, 0, 0.03)',
            }}
          >
            {/* Header Form */}
            <div
              style={{
                paddingBottom: '20px',
                borderBottom: '1px solid #F1F5F9',
                marginBottom: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    background: '#DCFCE7',
                    color: '#15803D',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '18px',
                    fontWeight: 800,
                  }}
                >
                  {selectedPlayer.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h2 style={{ fontSize: '19px', fontWeight: 800, color: '#111827', margin: 0 }}>
                      Đánh Giá: {selectedPlayer.name}
                    </h2>
                    <span
                      style={{
                        background: selectedPlayer.isDoublesGuest ? '#FEF3C7' : '#E0F2FE',
                        color: selectedPlayer.isDoublesGuest ? '#B45309' : '#0284C7',
                        border: selectedPlayer.isDoublesGuest ? '1px solid #FDE68A' : 'none',
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '6px',
                      }}
                    >
                      {selectedPlayer.isDoublesGuest
                        ? `🏸 ${selectedPlayer.role} (Đi cùng ${selectedPlayer.representedBy})`
                        : selectedPlayer.role || 'Cùng sân'}
                    </span>
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#64748B', marginTop: '2px' }}>
                    {checkoutSession.courtName} • {checkoutSession.courtId} • Kết thúc {checkoutSession.checkOutTime}
                  </div>
                </div>
              </div>

              {isAlreadyReviewed && (
                <div
                  style={{
                    background: '#F0FDF4',
                    border: '1px solid #BBF7D0',
                    color: '#15803D',
                    padding: '6px 12px',
                    borderRadius: '10px',
                    fontSize: '12px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                    task_alt
                  </span>
                  Bạn đã gửi đánh giá cho người chơi này
                </div>
              )}
            </div>

            {/* BẮT ĐẦU FORM */}
            <form onSubmit={handleSubmitRating}>
              {/* PHẦN 1: CHẤM ĐIỂM SAO */}
              <div
                style={{
                  background: '#F8FAFC',
                  borderRadius: '16px',
                  border: '1px solid #E2E8F0',
                  padding: '20px',
                  marginBottom: '22px',
                  textAlign: 'center',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: 800,
                    color: '#334155',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    marginBottom: '10px',
                  }}
                >
                  1. Chấm Điểm Sao Cho Bạn Chơi Cùng Sân (Bắt buộc)
                </label>

                {/* Dãy sao tương tác */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  {[1, 2, 3, 4, 5].map((star) => {
                    const isFilled = star <= (hoverRating || rating)
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleSelectStar(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '4px',
                          outline: 'none',
                          transform: isFilled ? 'scale(1.12)' : 'scale(1)',
                          transition: 'transform 0.15s ease',
                        }}
                        title={`${star} sao`}
                      >
                        <span
                          className="material-symbols-outlined"
                          style={{
                            fontSize: '44px',
                            color: isFilled ? '#EAB308' : '#CBD5E1',
                            fontVariationSettings: isFilled ? "'FILL' 1" : "'FILL' 0",
                            transition: 'color 0.15s ease',
                          }}
                        >
                          star
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* Nhãn mô tả số sao */}
                <div
                  style={{
                    marginTop: '8px',
                    fontSize: '13px',
                    fontWeight: 700,
                    color: rating >= 4 ? '#15803D' : rating === 3 ? '#D97706' : '#DC2626',
                  }}
                >
                  {getStarLabel(hoverRating || rating)}
                </div>

                {/* Fair Play Points Translation Formula - Image 3: Điểm Fair Play = số sao x 20 */}
                <div
                  style={{
                    marginTop: '12px',
                    padding: '8px 14px',
                    background: '#ECFDF5',
                    borderRadius: '12px',
                    border: '1px solid #A7F3D0',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '12px',
                    color: '#065F46',
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '18px', color: '#059669' }}>
                    verified_user
                  </span>
                  <span>
                    Quy đổi Fair Play: <strong>{rating} sao = +{rating * 20} điểm</strong> (Điểm Fair Play = số sao × 20, thang điểm 0 - 100)
                  </span>
                </div>
              </div>

              {/* PHẦN 1b: CHỌN LÝ DO KHI ĐÁNH GIÁ 1 - 2 SAO (Bắt buộc reasonId theo BE) */}
              {isLowRating && (
                <fieldset
                  style={{
                    background: '#FEF2F2',
                    borderRadius: '16px',
                    border: '1.5px solid #FCA5A5',
                    padding: '18px 20px',
                    margin: '0 0 22px 0',
                    transformOrigin: 'top',
                    animation: 'snx-slide-down 0.28s ease-out',
                  }}
                >
                  <legend
                    style={{
                      fontSize: '13px',
                      fontWeight: 800,
                      color: '#991B1B',
                      padding: '0 8px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '18px', color: '#DC2626' }}>
                      report
                    </span>
                    <span>Lý Do Đánh Giá {rating} Sao (Bắt buộc) *</span>
                  </legend>

                  {loadingReasons ? (
                    <div style={{ fontSize: '13px', color: '#7F1D1D', fontWeight: 600 }}>
                      Đang tải danh sách lý do đánh giá từ hệ thống…
                    </div>
                  ) : reasonsError || fairPlayReasons.length === 0 ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '13px', color: '#991B1B', fontWeight: 600 }}>
                        {reasonsError || 'Chưa tải được danh sách lý do đánh giá 1 - 2 sao.'}
                      </span>
                      <button
                        type="button"
                        onClick={handleRetryReasons}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: '1px solid #DC2626',
                          background: '#FFFFFF',
                          color: '#DC2626',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Tải lại lý do
                      </button>
                    </div>
                  ) : (
                    <div role="radiogroup" aria-label="Lý do đánh giá 1-2 sao" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {fairPlayReasons.map((reason) => {
                        const isChecked = String(selectedReasonId) === String(reason.id)
                        return (
                          <label
                            key={String(reason.id)}
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '10px',
                              padding: '10px 12px',
                              borderRadius: '12px',
                              border: isChecked ? '1.5px solid #DC2626' : '1px solid #FECACA',
                              background: isChecked ? '#FEE2E2' : '#FFFFFF',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            <input
                              type="radio"
                              name="fairPlayReason"
                              value={String(reason.id)}
                              checked={isChecked}
                              onChange={() => setSelectedReasonId(reason.id)}
                              style={{ marginTop: '3px', accentColor: '#DC2626', cursor: 'pointer' }}
                            />
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#1E293B' }}>
                                {reason.label}
                              </div>
                              {reason.description && (
                                <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                  {reason.description}
                                </div>
                              )}
                            </div>
                          </label>
                        )
                      })}

                      {(selectedReasonId == null || selectedReasonId === '') && (
                        <div style={{ fontSize: '12px', color: '#B91C1C', fontWeight: 700, marginTop: '4px' }}>
                          ⚠️ Vui lòng chọn 1 lý do để tiếp tục gửi đánh giá 1 - 2 sao.
                        </div>
                      )}
                    </div>
                  )}
                </fieldset>
              )}

              {/* PHẦN 2: VIẾT NHẬN XÉT BẰNG CHỮ */}
              <div style={{ marginBottom: '22px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '8px',
                  }}
                >
                  <label
                    style={{
                      fontSize: '13px',
                      fontWeight: 800,
                      color: isOtherReasonSelected ? '#991B1B' : '#1E293B',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <span>
                      {isOtherReasonSelected
                        ? '2. Viết Nhận Xét Đánh Giá (Bắt buộc nhập chữ cho Lý do 4 - Khác)'
                        : '2. Viết Nhận Xét Đánh Giá (Không bắt buộc)'}
                    </span>
                    {isOtherReasonSelected && <span style={{ color: '#DC2626' }}>*</span>}
                  </label>
                  {isOtherReasonSelected && (
                    <span
                      style={{
                        fontSize: '12px',
                        color: hasTextLetters(writtenReview) && writtenReview.trim().length >= 10 ? '#15803D' : '#94A3B8',
                        fontWeight: 600,
                      }}
                    >
                      {writtenReview.trim().length}/10 ký tự tối thiểu
                    </span>
                  )}
                </div>

                <textarea
                  rows={4}
                  value={writtenReview}
                  required={isOtherReasonSelected}
                  aria-required={isOtherReasonSelected}
                  placeholder={
                    isOtherReasonSelected
                      ? 'Bạn đã chọn Lý do Khác — vui lòng nhập nhận xét chi tiết bằng chữ (tối thiểu 10 ký tự)...'
                      : undefined
                  }
                  onChange={(e) => setWrittenReview(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    borderRadius: '14px',
                    border:
                      isOtherReasonSelected && (!hasTextLetters(writtenReview) || writtenReview.trim().length < 10)
                        ? '1.5px solid #F87171'
                        : '1.5px solid #CBD5E1',
                    fontSize: '14px',
                    lineHeight: 1.5,
                    color: '#1E293B',
                    fontFamily: 'inherit',
                    outline: 'none',
                    resize: 'vertical',
                    boxSizing: 'border-box',
                    background: '#FAFAFA',
                    transition: 'border-color 0.2s',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#16A34A'
                    e.target.style.background = '#ffffff'
                  }}
                  onBlur={(e) => {
                    e.target.style.background = '#FAFAFA'
                  }}
                />

                {isOtherReasonSelected && (!hasTextLetters(writtenReview) || writtenReview.trim().length < 10) && (
                  <div role="alert" style={{ marginTop: '6px', fontSize: '12px', color: '#DC2626', fontWeight: 700 }}>
                    ⚠️ Khi chọn Lý do 4 (Khác), ô Nhận xét bắt buộc phải nhập chữ (tối thiểu 10 ký tự).
                  </div>
                )}

                {/* Trình độ thật so với Elo (POST /api/v1/ratings/feedback) */}
                <div style={{ marginTop: '14px', padding: '12px 14px', borderRadius: '12px', background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
                    Trình độ thật của {selectedPlayer.name || 'người này'} so với Elo hiện tại? <span style={{ fontWeight: 500, color: '#64748B' }}>(không bắt buộc)</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {SKILL_VERDICTS.map(([value, label]) => (
                      <button key={value} type="button" aria-pressed={skillVerdict === value} onClick={() => setSkillVerdict(skillVerdict === value ? '' : value)}
                        style={{ padding: '6px 12px', borderRadius: '999px', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', border: skillVerdict === value ? '2px solid #15803D' : '1px solid #CBD5E1', background: skillVerdict === value ? '#DCFCE7' : '#FFFFFF', color: '#0F172A' }}>
                        {label}
                      </button>
                    ))}
                  </div>
                  {selectedPlayer.userId && (
                    <button type="button" onClick={() => setReportingPlayer(selectedPlayer)}
                      style={{ marginTop: '10px', background: 'none', border: 'none', padding: 0, color: '#B91C1C', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}>
                      Báo cáo người chơi này (bùng kèo, phi thể thao, khai gian trình độ…)
                    </button>
                  )}
                </div>

                {/* Gợi ý mẫu câu nhanh */}
                <div style={{ marginTop: '10px' }}>
                  <div
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      color: '#64748B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.4px',
                      marginBottom: '6px',
                    }}
                  >
                    GỢI Ý NHẬN XÉT NHANH (NHẤP ĐỂ CHÈN):
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {quickTags.map((tag, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleAddTag(tag)}
                        style={{
                          background: '#F1F5F9',
                          border: '1px solid #E2E8F0',
                          borderRadius: '8px',
                          padding: '4px 10px',
                          fontSize: '11.5px',
                          fontWeight: 600,
                          color: '#334155',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#DCFCE7'
                          e.currentTarget.style.color = '#15803D'
                          e.currentTarget.style.borderColor = '#86EFAC'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = '#F1F5F9'
                          e.currentTarget.style.color = '#334155'
                          e.currentTarget.style.borderColor = '#E2E8F0'
                        }}
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '16px',
                  borderTop: '1px solid #F1F5F9',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div style={{ fontSize: '12px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '16px', color: '#15803D' }}>
                    verified_user
                  </span>
                  Đánh giá có huy hiệu xác thực <strong>✓ Đã check-out cùng sân</strong>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    style={{
                      padding: '10px 18px',
                      borderRadius: '12px',
                      background: '#F1F5F9',
                      border: 'none',
                      color: '#475569',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Bỏ qua / Về Dashboard
                  </button>

                  <button
                    type="submit"
                    disabled={!canSubmitRating}
                    style={{
                      padding: '11px 24px',
                      borderRadius: '12px',
                      background: canSubmitRating
                        ? 'linear-gradient(135deg, #15803D 0%, #16A34A 100%)'
                        : '#CBD5E1',
                      border: 'none',
                      color: '#ffffff',
                      fontSize: '13.5px',
                      fontWeight: 800,
                      cursor: canSubmitRating ? 'pointer' : 'not-allowed',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      boxShadow: canSubmitRating
                        ? '0 4px 14px rgba(22, 163, 74, 0.25)'
                        : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                      send
                    </span>
                    Gửi Đánh Giá Sau Trận
                  </button>
                </div>
              </div>
            </form>

            {/* DANH SÁCH CÁC ĐÁNH GIÁ ĐÃ GỬI TRONG PHIÊN NÀY */}
            {submittedReviews.length > 0 && (
              <div style={{ marginTop: '32px', paddingTop: '20px', borderTop: '1px solid #F1F5F9' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#111827', margin: '0 0 12px 0' }}>
                  Đánh Giá Đã Gửi Gần Đây ({submittedReviews.length})
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {submittedReviews.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '12px',
                        background: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 800, color: '#1E293B' }}>
                            Đánh giá: {item.targetPlayer || 'Người chơi'}
                          </span>
                          <span
                            style={{
                              background: '#DCFCE7',
                              color: '#15803D',
                              fontSize: '10px',
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: '6px',
                            }}
                          >
                            ✓ Check-out cùng sân
                          </span>
                        </div>

                        {/* Điểm sao */}
                        <div style={{ color: '#EAB308', fontSize: '12px' }}>
                          {[...Array(item.rating || 5)].map((_, i) => (
                            <span key={i}>★</span>
                          ))}
                        </div>
                      </div>

                      {item.reasonLabel && (
                        <div style={{ fontSize: '12px', color: '#B91C1C', fontWeight: 700, marginBottom: '4px' }}>
                          Lý do: {item.reasonLabel}
                        </div>
                      )}

                      <div style={{ fontSize: '13px', color: '#475569', fontStyle: 'italic', lineHeight: 1.45 }}>
                        "{item.content}"
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
        </>
      )}

      {/* ===================== TAB 2: ĐÁNH GIÁ SÂN THEO TỪNG LƯỢT CHƠI ===================== */}
      {/* Mỗi đơn đặt sân đã check-in có nút riêng (gửi bookingId). Kèo đã tham gia và giải đã thi đấu đánh giá ở trang tương ứng. */}
      {activeRatingTab === 'facility' && (
        <div className="snx-card snx-stack" style={{ maxWidth: '900px', margin: '0 auto', gap: 14 }}>
          <div>
            <h2 className="snx-card-title">Đánh giá sân theo lượt chơi</h2>
            <p className="snx-card-subtitle">
              Mỗi lượt chơi đã check-in và check-out được đánh giá 1 lần. Kèo đã tham gia đánh giá ở mục{' '}
              <Link to="/community?tab=joined">Kèo đã tham gia</Link>, giải đấu ở mục <Link to="/tournament?tab=mine">Giải của tôi</Link>.
            </p>
          </div>
          {playedBookings === null ? (
            <p className="snx-muted">Đang tải các lượt chơi đã check-in…</p>
          ) : playedBookings.length === 0 ? (
            <p className="snx-muted">Bạn chưa có đơn đặt sân nào đã check-in.</p>
          ) : (
            <div className="snx-list">
              {playedBookings.map((item) => (
                <div key={item.bookingId} className="snx-list-item" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: 14 }}>{item.facilityName || 'Cơ sở'}</strong>
                    <div className="snx-muted">{[item.courtName, item.startTime && `${fmtTime(item.startTime)} ${fmtDate(item.startTime)}`].filter(Boolean).join(' · ')}</div>
                  </div>
                  <FacilityReviewAction target={{ bookingId: item.bookingId }} subject={item.facilityName} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {reportingPlayer && (
        <ReportModal targetType="USER" targetUserId={reportingPlayer.userId} subject={reportingPlayer.name} onClose={() => setReportingPlayer(null)} />
      )}
    </div>
  )
}

export default PostMatchRating
