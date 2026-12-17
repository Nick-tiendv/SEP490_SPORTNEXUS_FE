import { useEffect, useState } from 'react'
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { claimLfgSlot, extractLfgTeamInfo, getLfgById, isCaptainOfTeam, lfgSkillLabel } from '../../api/player/lfgApi.js'
import { getMyTeams } from '../../api/player/teamApi.js'
import { useCurrentUser } from '../../hooks/useCurrentUser.js'
import { vnClock } from '../../utils/vnTime.js'
import { getWallet } from '../../api/player/walletApi.js'
import { handleInsufficientBalance } from '../Wallet/insufficientBalance.js'

function FlashClaim() {
  const currentUser = useCurrentUser()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()

  const matchFromState = location.state?.match || null
  const cardId = searchParams.get('cardId') || matchFromState?.id || null

  // Chi tiết kèo từ BE (GET /api/v1/lfgs/{cardId}): phí giữ slot = pricePerPerson do BE tính.
  // Không dựa vào state điều hướng (mất khi tải lại trang / mở từ "Kèo gợi ý" chỉ có cardId → hiện 0 đ).
  const [cardResult, setCardResult] = useState(null) // { id, data, error }
  useEffect(() => {
    if (!cardId) return undefined
    let cancelled = false
    getLfgById(cardId)
      .then((data) => { if (!cancelled) setCardResult({ id: cardId, data, error: '' }) })
      .catch((error) => { if (!cancelled) setCardResult({ id: cardId, data: null, error: error?.message || 'Không tải được thông tin kèo.' }) })
    return () => { cancelled = true }
  }, [cardId])
  const cardDetail = cardResult?.id === cardId ? cardResult.data : null
  const cardLoading = Boolean(cardId) && cardResult?.id !== cardId
  const cardError = cardResult?.id === cardId ? cardResult.error : ''
  const isRequireApproval = cardDetail ? Boolean(cardDetail.requireApproval) : Boolean(matchFromState?.requireApproval)

  const [walletBalance, setWalletBalance] = useState(() => {
    const saved = localStorage.getItem('escrow_balance')
    return saved !== null ? Number(saved) : 0
  })

  const [selectedSide, setSelectedSide] = useState('any')
  const [myTeams, setMyTeams] = useState([])
  const [claimMode, setClaimMode] = useState('solo')
  const [selectedClaimTeamId, setSelectedClaimTeamId] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)
  const [successInfo, setSuccessInfo] = useState(null)

  const teamInfo = extractLfgTeamInfo(cardDetail || matchFromState || {})
  const captainTeams = myTeams.filter(
    (t) => isCaptainOfTeam(t, currentUser?.id) && !t.isLocked && (!teamInfo.hostTeamId || t.id !== teamInfo.hostTeamId),
  )
  // Kèo đội: bắt buộc nhận bằng đội (không có lựa chọn cá nhân)
  const teamOnly = Boolean(teamInfo.isTeamMatch)
  const asTeam = teamOnly || claimMode === 'team'
  const claimTeamId = selectedClaimTeamId || captainTeams[0]?.id || ''

  useEffect(() => {
    let active = true
    getMyTeams()
      .then((teams) => {
        if (!active || !Array.isArray(teams)) return
        setMyTeams(teams)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  // Thông tin kèo hiển thị: lấy từ chi tiết BE, thiếu thì dùng dữ liệu bảng tin; không dùng giá trị mẫu
  const loadingText = cardLoading ? 'Đang tải…' : '—'
  const info = cardDetail
    ? {
        sport: (cardDetail.sportName || 'Kèo ghép').toUpperCase(),
        level: lfgSkillLabel(cardDetail.skillLevelTag) || 'Mọi trình độ',
        title: cardDetail.description || `Kèo ${cardDetail.sportName || 'ghép trận'}`,
        location: [cardDetail.courtName, cardDetail.facilityName, cardDetail.facilityAddress].filter(Boolean).join(', ') || '—',
        time: cardDetail.startTime
          ? `${vnClock(cardDetail.startTime)} - ${vnClock(cardDetail.endTime)}, ${new Date(cardDetail.startTime).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}`
          : '—',
      }
    : {
        sport: matchFromState?.sportBadge || loadingText,
        level: matchFromState?.levelTag || loadingText,
        title: matchFromState?.title || loadingText,
        location: matchFromState?.location || loadingText,
        time: matchFromState?.time || loadingText,
      }
  // Phe A / B chỉ có ở kèo đối kháng cá nhân (sideSize = số người mỗi phe); kèo đội thì đội nhận là phe đối diện, kèo giao lưu không chia phe
  const sideSize = Number(cardDetail?.sideSize ?? matchFromState?.sideSize) || 0
  const hasSides = sideSize > 0 && !teamOnly

  // Ưu tiên giá BE; chỉ dùng giá từ bảng tin (cũng là pricePerPerson của BE) khi chưa tải được chi tiết
  const priceFromBe = cardDetail?.pricePerPerson ?? matchFromState?.price
  const depositKnown = priceFromBe != null && priceFromBe !== '' && Number.isFinite(Number(priceFromBe))
  const depositFee = depositKnown ? Number(priceFromBe) : 0

  // Lấy số dư ví thật khi mở trang
  useEffect(() => {
    getWallet().then((w) => setWalletBalance(w.balance)).catch(() => {})
  }, [])

  // 2.6 Người tham gia Bước 2: POST /api/v1/lfgs/{cardId}/claim
  const handleConfirm = async () => {
    setErrorMessage(null)
    setSuccessInfo(null)
    if (!cardId) {
      setErrorMessage('Không xác định được kèo cần nhận suất. Vui lòng chọn kèo từ bảng tin.')
      return
    }

    if (!depositKnown) {
      setErrorMessage(cardError || 'Chưa xác định được phí giữ slot của kèo. Vui lòng thử lại.')
      return
    }
    // Kèo đội (Team vs Team): chỉ đội trưởng nhận, bằng đội của mình (cả đội được tính vào kèo)
    if (teamOnly && captainTeams.length === 0) {
      setErrorMessage('Kèo đội (Team vs Team): chỉ đội trưởng của một đội mới nhận được kèo này.')
      return
    }
    if (asTeam && !claimTeamId) {
      setErrorMessage('Vui lòng chọn đội đại diện để nhận kèo bằng đội.')
      return
    }
    // Số dư không đủ: BE trả INSUFFICIENT_BALANCE → popup nạp PayOS (xử lý trong catch)
    const claimBody = {
      side: hasSides ? selectedSide : undefined,
      friendIds: [],
      friendPayMode: 'me',
      challengerTeamId: asTeam ? claimTeamId : null,
    }
    setIsSubmitting(true)
    try {
      await claimLfgSlot(cardId, claimBody)

      // Image 2:
      // Kèo không cần duyệt: trừ tiền ngay, vào kèo luôn.
      // Kèo cần duyệt: chỉ gửi yêu cầu, tiền bị giữ khi chủ kèo duyệt.
      if (!isRequireApproval) {
        getWallet().then((w) => setWalletBalance(w.balance)).catch(() => {})
      }

      setSuccessInfo(
        isRequireApproval
          ? 'Đã gửi yêu cầu tham gia kèo thành công. Tiền cọc được giữ trong ví của bạn cho đến khi chủ kèo xét duyệt.'
          : 'Giữ slot thành công. Tiền cọc đã được chuyển vào quỹ Escrow đảm bảo. Bạn đã vào kèo.'
      )

      setTimeout(() => {
        navigate('/community?tab=joined')
      }, 1500)
    } catch (err) {
      console.warn('[FlashClaim] Lỗi nhận suất:', err)
      if (await handleInsufficientBalance(err, { action: 'CLAIM_LFG', cardId, body: claimBody, donePath: '/community?tab=joined' })) return
      // Image 2: Nhận suất có thể bị từ chối 403 khi điểm Fair Play thấp hơn ngưỡng Admin đặt (mặc định 50/100) hoặc đang bị Admin cấm nhận suất. Hiện nguyên câu message (có điểm hiện tại và ngưỡng).
      const msg = err?.message || 'Không thể nhận suất tham gia kèo này.'
      setErrorMessage(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col w-full h-[calc(100vh-4rem)] relative overflow-hidden">
      {/* Background Simulation */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] bg-gradient-to-tr from-[#EAF7EE] via-[#DCFCE7]/60 to-transparent rounded-full blur-[110px]"></div>
      </div>

      {/* Modal Centered */}
      <div className="relative z-10 w-full h-full flex items-center justify-center p-4 backdrop-blur-md">
        <div className="w-full max-w-lg bg-white border border-gray-200/90 rounded-[20px] shadow-2xl overflow-hidden flex flex-col p-6 sm:p-7">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#EAF7EE] flex items-center justify-center text-[#15803D]">
                <span className="material-symbols-outlined text-[22px]">bolt</span>
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-[#111827] leading-tight">
                  Xác nhận chọn Slot nhanh (Claim Slot)
                </h3>
                <p className="text-[13px] text-gray-500 font-medium">
                  {isRequireApproval
                    ? 'Kèo cần duyệt: Gửi yêu cầu, tiền cọc bảo lưu trong ví bạn'
                    : 'Kèo không cần duyệt: Trừ tiền ngay, vào kèo luôn qua Escrow'}
                </p>
              </div>
            </div>
            <button
              className="p-1.5 rounded-xl hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
              onClick={() => navigate('/community')}
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          {/* Chi Tiết Thông Tin Trận Đấu */}
          <div className="bg-[#F8FAF9] border border-gray-200/80 rounded-[20px] p-4 my-4 relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-gray-200/60 pb-3 mb-3">
              <div className="flex items-center gap-2.5">
                <span className="text-[13px] font-bold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1E40AF]">
                  {info.sport}
                </span>
                <span className="text-[13px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {info.level}
                </span>
              </div>
              <span className={`text-[13px] font-bold px-2.5 py-0.5 rounded-lg ${
                isRequireApproval ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100/70 text-emerald-800'
              }`}>
                {isRequireApproval ? 'Cần chủ kèo duyệt' : 'Vào ngay'}
              </span>
            </div>

            <h4 className="font-extrabold text-[#111827] text-sm sm:text-base leading-snug mb-3">
              {info.title}
            </h4>

            {teamInfo.isTeamMatch && (
              <div className="mb-3 p-2.5 rounded-xl bg-gradient-to-r from-[#F0FDF4] via-white to-[#EFF6FF] border border-[#BBF7D0] flex items-center justify-between gap-2">
                <span className="font-extrabold text-[13px] text-[#14532D] truncate">
                  {teamInfo.hostTeamName || 'Đội chủ kèo'}
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-[#111827] text-white text-[13px] font-black shrink-0">VS</span>
                <span className={`font-extrabold text-[13px] truncate ${teamInfo.challengerTeamName ? 'text-[#1E40AF]' : 'text-amber-700 italic'}`}>
                  {teamInfo.challengerTeamName || 'Đang chờ đội đối thủ'}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[13px] text-gray-600">
              <div className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[17px] text-[#166534] shrink-0 mt-0.5">location_on</span>
                <div>
                  <span className="text-[13px] text-gray-400 block font-semibold">Địa điểm sân</span>
                  <span className="text-gray-800 font-medium leading-tight">
                    {info.location}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[17px] text-[#166534] shrink-0 mt-0.5">schedule</span>
                <div>
                  <span className="text-[13px] text-gray-400 block font-semibold">Thời gian thi đấu</span>
                  <span className="text-gray-800 font-semibold">{info.time}</span>
                </div>
              </div>
            </div>

            {/* Chọn Phe / Bên: chỉ kèo đối kháng (sideSize) mới có phe A / B thật */}
            {hasSides && (
            <div className="mt-3 pt-3 border-t border-gray-200/60 flex items-center justify-between text-[13px]">
              <span className="text-gray-600 font-bold">Chọn phe ({sideSize} vs {sideSize}):</span>
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'any', label: 'Hệ thống xếp' },
                  { id: 'A', label: 'Phe A' },
                  { id: 'B', label: 'Phe B' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSide(s.id)}
                    className={`px-2.5 py-1 rounded-lg text-[13px] font-bold transition-[color,background-color,border-color,box-shadow,transform,opacity] ${
                      selectedSide === s.id
                        ? 'bg-[#166534] text-white shadow-2xs'
                        : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            )}

            {teamOnly && (
              <p className="mt-3 pt-3 border-t border-gray-200/60 text-[13px] text-[#166534] leading-relaxed m-0">
                Kèo đội: chỉ <strong>đội trưởng</strong> nhận kèo bằng đội của mình. <strong>Toàn bộ thành viên trong đội</strong> sẽ nhận thông báo và được tính vào kèo.
                Tiền sân <strong>chia đôi cho 2 đội trưởng</strong>, không chia tiền trong đội.
                {captainTeams.length === 0 && <strong className="block text-amber-700 mt-1">Bạn chưa là đội trưởng của đội nào nên chưa nhận được kèo này.</strong>}
              </p>
            )}
            {captainTeams.length > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-200/60 flex flex-col gap-2 text-[13px]">
                <span className="text-[#14532D] font-extrabold">{teamOnly ? 'Đội nhận kèo:' : 'Hình thức nhận kèo:'}</span>
                {!teamOnly && <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setClaimMode('solo')}
                    className={`py-2 px-2.5 rounded-xl font-bold border transition-[color,background-color,border-color,box-shadow,transform,opacity] cursor-pointer ${
                      claimMode === 'solo'
                        ? 'bg-white text-[#111827] border-[#15803D] ring-2 ring-[#15803D]/20'
                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    Cá nhân
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setClaimMode('team')
                      if (!selectedClaimTeamId && captainTeams[0]) setSelectedClaimTeamId(captainTeams[0].id)
                    }}
                    className={`py-2 px-2.5 rounded-xl font-bold border transition-[color,background-color,border-color,box-shadow,transform,opacity] cursor-pointer ${
                      claimMode === 'team'
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-[#F0FDF4] text-[#15803D] border-[#86EFAC]'
                    }`}
                  >
                    Nhận kèo bằng Đội
                  </button>
                </div>}
                {asTeam && (
                  <select
                    aria-label="Chọn đội nhận kèo"
                    value={claimTeamId}
                    onChange={(e) => setSelectedClaimTeamId(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-[#86EFAC] bg-white text-[13px] font-bold text-[#111827] outline-none"
                  >
                    {captainTeams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                        {team.sportName ? ` — ${team.sportName}` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          {/* Financial Summary: Khung tiền */}
          <div className="bg-[#F8FAF9] p-4 rounded-[20px] border border-gray-200/80 flex flex-col gap-2.5 mb-4">
            <div className="flex justify-between items-center text-[13px] text-gray-600">
              <span className="font-medium">Số dư ví hiện tại:</span>
              <span className="font-bold text-[#111827]">
                {new Intl.NumberFormat('vi-VN').format(walletBalance)} Điểm
              </span>
            </div>
            <div className="flex justify-between items-center text-sm font-bold text-[#111827] pt-1.5 border-t border-gray-200/60">
              <span>Phí cọc giữ slot:</span>
              <span className="text-[#15803D] font-extrabold text-base">
                {depositKnown ? `${new Intl.NumberFormat('vi-VN').format(depositFee)} Điểm` : cardLoading ? 'Đang tải…' : '—'}
              </span>
            </div>
            <div className="flex justify-between items-center text-[13px] text-gray-600 pt-1.5 border-t border-gray-200/60">
              <span className="font-medium">Số dư còn lại:</span>
              <span className={`font-bold ${walletBalance - depositFee < 0 ? 'text-red-600' : 'text-[#111827]'}`}>
                {depositKnown ? `${new Intl.NumberFormat('vi-VN').format(walletBalance - depositFee)} Điểm` : '—'}
              </span>
            </div>
            {!depositKnown && !cardLoading && cardError && (
              <p className="text-[13px] text-red-600 font-semibold m-0">{cardError}</p>
            )}
          </div>

          {/* Fair Play & Rejection Notice */}
          <div className="flex items-start gap-2.5 bg-[#EAF7EE] border border-[#C6E7BE] rounded-xl p-3 mb-4 text-[13px] text-[#1C3524] leading-relaxed">
            <span className="material-symbols-outlined text-[#15803D] text-[18px] shrink-0 mt-0.5">verified_user</span>
            <div>
              <span className="font-bold">Quy chuẩn Fair Play:</span> Điểm Fair Play của bạn phải đạt từ ngưỡng tối thiểu (mặc định 50/100) và không bị cấm nhận suất để tham gia.
            </div>
          </div>

          {/* Error Banner: 403 Fair Play or other */}
          {errorMessage && (
            <div className="p-3.5 mb-4 rounded-xl bg-red-50 border border-red-200 text-[13px] text-red-700 flex items-start gap-2">
              <span className="material-symbols-outlined text-red-600 text-[18px] shrink-0 mt-0.5">gpp_bad</span>
              <div className="leading-relaxed">
                <strong className="block font-bold">Không nhận được suất:</strong>
                {errorMessage}
              </div>
            </div>
          )}

          {/* Success Banner */}
          {successInfo && (
            <div className="p-3.5 mb-4 rounded-xl bg-emerald-50 border border-emerald-200 text-[13px] text-emerald-800 flex items-start gap-2">
              <span className="material-symbols-outlined text-emerald-600 text-[18px] shrink-0 mt-0.5">check_circle</span>
              <div className="leading-relaxed">{successInfo}</div>
            </div>
          )}

          {/* Buttons */}
          <div className="flex items-center gap-3">
            <button
              className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-[13px] font-bold hover:bg-gray-50 transition-colors"
              onClick={() => navigate('/community')}
              disabled={isSubmitting}
            >
              Huỷ bỏ
            </button>
            <button
              className="snx-btn snx-btn--primary snx-btn--sm flex-1"
              onClick={handleConfirm}
              disabled={isSubmitting || !depositKnown || (teamOnly && captainTeams.length === 0)}
            >
              <span className="material-symbols-outlined text-[17px]">
                {isSubmitting ? 'sync' : 'check_circle'}
              </span>
              <span>
                {isSubmitting
                  ? 'Đang gửi...'
                  : isRequireApproval
                  ? 'Gửi yêu cầu vào kèo'
                  : 'Xác nhận giữ slot ngay'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FlashClaim
