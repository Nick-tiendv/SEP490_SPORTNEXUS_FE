// Dashboard.jsx — SportNexus Player Dashboard
// Thứ tự: hero (ảnh theo môn, lời chào, trận sắp tới, lối tắt có ảnh, lọc môn) → gợi ý (tab) → tìm sân → kèo đang thiếu người (style trong home.css)

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { Link, useNavigate } from 'react-router-dom'
import { useSport } from '../Context/sportContext.js'
import { useCurrentUser } from '../../hooks/useCurrentUser.js'
import { categoryToSportKey, searchFacilities } from '../../api/player/facilityApi.js'
import { sportMetaOf } from '../LFG/lfgSuggestionEngine.js'
import { getUpcomingBookings } from '../../api/player/bookingApi.js'
import { enrichPlayerBookings } from '../../api/player/bookingApi.js'
import SplitBookings from '../Booking/SplitBookings.jsx'
import { getLfgs, lfgSkillLabel } from '../../api/player/lfgApi.js'
import HomeRecommendations, { ZoneError } from './HomeRecommendations.jsx'
import { sportStyle } from '../Context/sportStyle.js'
import { BulkDiscountBadge } from '../Booking/Recurring/BulkDiscount.jsx'
import { facilityDiscountPercent } from '../Booking/Recurring/recurringBooking.js'
import { eloText, usePlayerStanding } from '../../hooks/usePlayerStanding.js'
import { vnClock, vnDayLabel } from '../Booking/AIChat/aiRealBooking.js'
import { getCurrentLocation } from '../../utils/geolocation.js'
import './home.css'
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

// Ảnh nền hero theo môn (ảnh Unsplash, giấy phép miễn phí). Môn chưa có ảnh riêng / chọn nhiều môn → ảnh chung.
const HERO_IMG = {
  all: '/sports-bg.jpg',
  badminton: heroBadminton,
  pickleball: heroPickleball,
  football: heroFootball,
  basketball: heroBasketball,
  tennis: heroTennis,
  volleyball: heroVolleyball,
}

// Lối tắt trên hero (thẻ có ảnh)
const QUICK_LINKS = [
  { to: '/court-finder', title: 'Đặt sân', desc: 'Chọn sân, chọn giờ, thanh toán bằng ví.', icon: 'calendar_month', img: cardCourt },
  { to: '/community', title: 'Tìm kèo', desc: 'Vào kèo đang thiếu người hoặc tự mở kèo.', icon: 'group', img: cardLfg },
  { to: '/tournament', title: 'Giải đấu', desc: 'Đăng ký giải phong trào hợp trình độ.', icon: 'emoji_events', img: cardTournament },
  { to: '/qr-pass', title: 'Vé QR của tôi', desc: 'Xuất trình vé khi đến sân.', icon: 'qr_code_2', img: cardQr },
]

// Component minh họa sơ đồ sân chính xác 100% theo tỷ lệ kỹ thuật và quy chuẩn quốc tế
export function SportCourtDiagram({ sport, width = 58, height = 32, style = {}, showDimensions = false }) {
  // -------------------------------------------------------------
  // 1. CẦU LÔNG (BADMINTON) — BWF STANDARD: 13.40m × 6.10m
  // -------------------------------------------------------------
  if (sport === 'badminton') {
    if (showDimensions) {
      // Bản vẽ kỹ thuật Blueprint CAD độ phân giải cao có thước đo chi tiết
      return (
        <svg
          width={width}
          height={height}
          viewBox="0 0 680 340"
          style={{ width: '100%', height: 'auto', display: 'block', background: '#0F172A', borderRadius: '12px', ...style }}
        >
          <defs>
            <linearGradient id="bwfBlueMat" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#15803D" />
              <stop offset="100%" stopColor="#166534" />
            </linearGradient>
            <pattern id="gridCadBadm" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="680" height="340" fill="#0B132B" rx="12" />
          <rect width="680" height="340" fill="url(#gridCadBadm)" />

          {/* Sân thi đấu chính BWF: 500px = 13.40m (~37.31 px/m), 228px = 6.10m (~37.37 px/m) */}
          {/* Lề ngoài (Surround): x=90..590, y=56..284 */}
          <rect x="74" y="42" width="532" height="256" rx="6" fill="#0D381E" stroke="rgba(74, 222, 128, 0.4)" strokeWidth="1" strokeDasharray="4,4" />
          <text x="80" y="52" fill="#4ADE80" fontSize="8" fontFamily="monospace">VÙNG ĐỆM AN TOÀN BWF (RUNOFF MIN 1.5M)</text>

          {/* Mặt thảm chính BWF */}
          <rect x="90" y="56" width="500" height="228" rx="2" fill="url(#bwfBlueMat)" stroke="#FFFFFF" strokeWidth="2" />

          {/* Vạch đánh đơn (Singles Sidelines cách biên 0.46m ~ 17.2px) */}
          <line x1="90" y1="73.2" x2="590" y2="73.2" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.95" />
          <line x1="90" y1="266.8" x2="590" y2="266.8" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.95" />

          {/* Vạch giao bóng dài đánh đôi (0.76m ~ 28.4px từ baseline) */}
          <line x1="118.4" y1="56" x2="118.4" y2="284" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.95" />
          <line x1="561.6" y1="56" x2="561.6" y2="284" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.95" />

          {/* Vạch giao bóng ngắn (Short service lines cách lưới 1.98m ~ 73.9px) */}
          <line x1="266.1" y1="56" x2="266.1" y2="284" stroke="#FFFFFF" strokeWidth="1.6" />
          <line x1="413.9" y1="56" x2="413.9" y2="284" stroke="#FFFFFF" strokeWidth="1.6" />

          {/* Đường trung tâm (Center line) */}
          <line x1="90" y1="170" x2="266.1" y2="170" stroke="#FFFFFF" strokeWidth="1.5" />
          <line x1="413.9" y1="170" x2="590" y2="170" stroke="#FFFFFF" strokeWidth="1.5" />

          {/* Lưới thi đấu tại tâm x=340 */}
          <line x1="340" y1="48" x2="340" y2="292" stroke="#FACC15" strokeWidth="3" strokeDasharray="3,1.5" />
          <circle cx="340" cy="50" r="4.5" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
          <circle cx="340" cy="290" r="4.5" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />

          {/* Chú thích khu vực trên sân */}
          <text x="192" y="125" fill="rgba(255,255,255,0.7)" fontSize="9.5" fontWeight="600" textAnchor="middle">Ô GIAO BÓNG TRÁI</text>
          <text x="192" y="222" fill="rgba(255,255,255,0.7)" fontSize="9.5" fontWeight="600" textAnchor="middle">Ô GIAO BÓNG PHẢI</text>
          <text x="488" y="125" fill="rgba(255,255,255,0.7)" fontSize="9.5" fontWeight="600" textAnchor="middle">Ô GIAO BÓNG PHẢI</text>
          <text x="488" y="222" fill="rgba(255,255,255,0.7)" fontSize="9.5" fontWeight="600" textAnchor="middle">Ô GIAO BÓNG TRÁI</text>

          {/* THƯỚC ĐO KÍCH THƯỚC KỸ THUẬT (DIMENSIONS) */}
          {/* 1. Chiều dài tổng thể trên cùng: 13.40m */}
          <line x1="90" y1="26" x2="590" y2="26" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="90" y1="20" x2="90" y2="32" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="590" y1="20" x2="590" y2="32" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="340" y="21" fill="#38BDF8" fontSize="11" fontWeight="bold" textAnchor="middle" fontFamily="monospace">13.40m (Chiều dài quy chuẩn BWF)</text>

          {/* 2. Chiều rộng bên trái: 6.10m & 5.18m */}
          <line x1="50" y1="56" x2="50" y2="284" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="44" y1="56" x2="56" y2="56" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="44" y1="284" x2="56" y2="284" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="40" y="174" fill="#38BDF8" fontSize="10.5" fontWeight="bold" textAnchor="middle" transform="rotate(-90 40 174)" fontFamily="monospace">6.10m Đôi / 5.18m Đơn</text>

          {/* 3. Phân đoạn chi tiết phía dưới */}
          <line x1="90" y1="312" x2="118.4" y2="312" stroke="#FDE047" strokeWidth="1" />
          <text x="104.2" y="325" fill="#FDE047" fontSize="8.5" textAnchor="middle">0.76m</text>

          <line x1="118.4" y1="312" x2="266.1" y2="312" stroke="#FDE047" strokeWidth="1" />
          <text x="192.2" y="325" fill="#FDE047" fontSize="8.5" textAnchor="middle">3.96m</text>

          <line x1="266.1" y1="312" x2="340" y2="312" stroke="#FDE047" strokeWidth="1" />
          <text x="303" y="325" fill="#FDE047" fontSize="8.5" textAnchor="middle">1.98m (Cách lưới)</text>

          <line x1="340" y1="312" x2="413.9" y2="312" stroke="#FDE047" strokeWidth="1" />
          <text x="377" y="325" fill="#FDE047" fontSize="8.5" textAnchor="middle">1.98m</text>

          <line x1="413.9" y1="312" x2="561.6" y2="312" stroke="#FDE047" strokeWidth="1" />
          <text x="487.7" y="325" fill="#FDE047" fontSize="8.5" textAnchor="middle">3.96m</text>

          <line x1="561.6" y1="312" x2="590" y2="312" stroke="#FDE047" strokeWidth="1" />
          <text x="575.8" y="325" fill="#FDE047" fontSize="8.5" textAnchor="middle">0.76m</text>

          {/* Chiều cao lưới */}
          <text x="340" y="40" fill="#FACC15" fontSize="8.5" fontWeight="bold" textAnchor="middle">LƯỚI: CỘT 1.55M • TÂM 1.524M</text>
        </svg>
      )
    }

    // Thumbnail mode
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 220 100"
        style={{ borderRadius: '8px', display: 'block', flexShrink: 0, boxShadow: '0 1px 4px rgba(0,0,0,0.18)', ...style }}
        title="Sơ đồ kỹ thuật sân Cầu Lông chuẩn BWF (13.40m × 6.10m)"
      >
        <defs>
          <linearGradient id="badmintonMatGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#15803D" />
            <stop offset="100%" stopColor="#166534" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="220" height="100" rx="5" fill="#0F5128" />
        <rect x="10" y="10" width="200" height="80" rx="1.5" fill="url(#badmintonMatGrad)" stroke="#FFFFFF" strokeWidth="1.2" />
        <line x1="10" y1="16" x2="210" y2="16" stroke="#FFFFFF" strokeWidth="0.8" strokeOpacity="0.9" />
        <line x1="10" y1="84" x2="210" y2="84" stroke="#FFFFFF" strokeWidth="0.8" strokeOpacity="0.9" />
        <line x1="21.3" y1="10" x2="21.3" y2="90" stroke="#FFFFFF" strokeWidth="0.8" strokeOpacity="0.9" />
        <line x1="198.7" y1="10" x2="198.7" y2="90" stroke="#FFFFFF" strokeWidth="0.8" strokeOpacity="0.9" />
        <line x1="80.5" y1="10" x2="80.5" y2="90" stroke="#FFFFFF" strokeWidth="0.9" />
        <line x1="139.5" y1="10" x2="139.5" y2="90" stroke="#FFFFFF" strokeWidth="0.9" />
        <line x1="10" y1="50" x2="80.5" y2="50" stroke="#FFFFFF" strokeWidth="0.9" />
        <line x1="139.5" y1="50" x2="210" y2="50" stroke="#FFFFFF" strokeWidth="0.9" />
        <line x1="110" y1="7" x2="110" y2="93" stroke="#FDE047" strokeWidth="1.8" strokeDasharray="2.5,1" />
        <circle cx="110" cy="7.5" r="1.8" fill="#FEF08A" />
        <circle cx="110" cy="92.5" r="1.8" fill="#FEF08A" />
      </svg>
    )
  }

  // -------------------------------------------------------------
  // 2. PICKLEBALL — USAPA STANDARD: 44ft × 20ft (13.41m × 6.10m)
  // -------------------------------------------------------------
  if (sport === 'pickleball') {
    if (showDimensions) {
      return (
        <svg
          width={width}
          height={height}
          viewBox="0 0 680 340"
          style={{ width: '100%', height: 'auto', display: 'block', background: '#0F172A', borderRadius: '12px', ...style }}
        >
          <defs>
            <linearGradient id="pckBlueCad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
            <linearGradient id="pckKitchenCad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0D9488" />
              <stop offset="100%" stopColor="#0F766E" />
            </linearGradient>
            <pattern id="gridCadPck" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="680" height="340" fill="#0B132B" rx="12" />
          <rect width="680" height="340" fill="url(#gridCadPck)" />

          {/* Vùng ngoài sân an toàn */}
          <rect x="74" y="44" width="532" height="252" rx="6" fill="#075985" stroke="rgba(56, 189, 248, 0.4)" strokeWidth="1" strokeDasharray="4,4" />
          <text x="80" y="54" fill="#38BDF8" fontSize="8" fontFamily="monospace">KHU VỰC CHẠY NGOÀI SÂN AN TOÀN (RUNOFF AREA)</text>

          {/* Sân chính USAPA: 500px = 44ft (~11.36 px/ft), 227px = 20ft (~11.36 px/ft) */}
          <rect x="90" y="60" width="500" height="227" rx="2" fill="url(#pckBlueCad)" stroke="#FFFFFF" strokeWidth="2" />

          {/* Khu vực Kitchen (Non-Volley Zone) 7ft (79.5px) mỗi bên từ lưới x=340 */}
          {/* Kitchen rộng 159px từ x=260.5 đến x=419.5 */}
          <rect x="260.5" y="60" width="159" height="227" fill="url(#pckKitchenCad)" />
          <line x1="260.5" y1="60" x2="260.5" y2="287" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="419.5" y1="60" x2="419.5" y2="287" stroke="#FFFFFF" strokeWidth="2" />

          {/* Đường trung tâm (Centerline) chia ô giao bóng CHỈ NẰM NGOÀI KITCHEN */}
          <line x1="90" y1="173.5" x2="260.5" y2="173.5" stroke="#FFFFFF" strokeWidth="1.8" />
          <line x1="419.5" y1="173.5" x2="590" y2="173.5" stroke="#FFFFFF" strokeWidth="1.8" />

          {/* Lưới Pickleball tại tâm x=340 */}
          <line x1="340" y1="52" x2="340" y2="295" stroke="#FDE047" strokeWidth="3" strokeDasharray="3,1.5" />
          <circle cx="340" cy="54" r="4.5" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
          <circle cx="340" cy="293" r="4.5" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
          {/* Dây đai giữa giữ lưới (Center strap 34 inch) */}
          <rect x="337" y="165" width="6" height="17" fill="#FFFFFF" rx="1.5" />

          {/* Nhãn ký hiệu khu vực */}
          <text x="340" y="125" fill="#FFFFFF" fontSize="10" fontWeight="bold" textAnchor="middle">THE KITCHEN</text>
          <text x="340" y="142" fill="#E0F2FE" fontSize="8" textAnchor="middle">NON-VOLLEY ZONE</text>
          <text x="175" y="125" fill="rgba(255,255,255,0.8)" fontSize="9.5" fontWeight="600" textAnchor="middle">RIGHT SERVICE AREA</text>
          <text x="175" y="230" fill="rgba(255,255,255,0.8)" fontSize="9.5" fontWeight="600" textAnchor="middle">LEFT SERVICE AREA</text>
          <text x="505" y="125" fill="rgba(255,255,255,0.8)" fontSize="9.5" fontWeight="600" textAnchor="middle">LEFT SERVICE AREA</text>
          <text x="505" y="230" fill="rgba(255,255,255,0.8)" fontSize="9.5" fontWeight="600" textAnchor="middle">RIGHT SERVICE AREA</text>

          {/* KÍCH THƯỚC QUY CHUẨN KỸ THUẬT */}
          {/* Chiều dài tổng thể trên cùng: 44 ft / 13.41m */}
          <line x1="90" y1="26" x2="590" y2="26" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="90" y1="20" x2="90" y2="32" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="590" y1="20" x2="590" y2="32" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="340" y="21" fill="#38BDF8" fontSize="11" fontWeight="bold" textAnchor="middle" fontFamily="monospace">44 ft (13.41m) — USAPA Regulation Length</text>

          {/* Chiều rộng bên trái: 20 ft / 6.10m */}
          <line x1="50" y1="60" x2="50" y2="287" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="44" y1="60" x2="56" y2="60" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="44" y1="287" x2="56" y2="287" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="40" y="174" fill="#38BDF8" fontSize="10.5" fontWeight="bold" textAnchor="middle" transform="rotate(-90 40 174)" fontFamily="monospace">20 ft (6.10m)</text>

          {/* Phân đoạn phía dưới: 15ft - 7ft - 7ft - 15ft */}
          <line x1="90" y1="312" x2="260.5" y2="312" stroke="#FDE047" strokeWidth="1" />
          <text x="175" y="325" fill="#FDE047" fontSize="9" textAnchor="middle">15 ft (4.57m)</text>

          <line x1="260.5" y1="312" x2="340" y2="312" stroke="#34D399" strokeWidth="1.2" />
          <text x="300" y="325" fill="#34D399" fontSize="9" fontWeight="bold" textAnchor="middle">7 ft</text>

          <line x1="340" y1="312" x2="419.5" y2="312" stroke="#34D399" strokeWidth="1.2" />
          <text x="380" y="325" fill="#34D399" fontSize="9" fontWeight="bold" textAnchor="middle">7 ft (Kitchen)</text>

          <line x1="419.5" y1="312" x2="590" y2="312" stroke="#FDE047" strokeWidth="1" />
          <text x="505" y="325" fill="#FDE047" fontSize="9" textAnchor="middle">15 ft (4.57m)</text>

          <text x="340" y="44" fill="#FACC15" fontSize="8.5" fontWeight="bold" textAnchor="middle">LƯỚI: 36 INCH (0.91M) BIÊN • 34 INCH (0.86M) TÂM</text>
        </svg>
      )
    }

    // Thumbnail mode
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 220 100"
        style={{ borderRadius: '8px', display: 'block', flexShrink: 0, boxShadow: '0 1px 4px rgba(0,0,0,0.18)', ...style }}
        title="Sơ đồ kỹ thuật sân Pickleball chuẩn USAPA (44ft × 20ft)"
      >
        <defs>
          <linearGradient id="pckMatGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#0369A1" />
          </linearGradient>
          <linearGradient id="pckKitchenGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#0F766E" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="220" height="100" rx="5" fill="#075985" />
        <rect x="10" y="10" width="200" height="80" rx="1.5" fill="url(#pckMatGrad)" stroke="#FFFFFF" strokeWidth="1.2" />
        <rect x="78.2" y="10" width="63.6" height="80" fill="url(#pckKitchenGrad)" />
        <line x1="78.2" y1="10" x2="78.2" y2="90" stroke="#FFFFFF" strokeWidth="1.2" />
        <line x1="141.8" y1="10" x2="141.8" y2="90" stroke="#FFFFFF" strokeWidth="1.2" />
        <line x1="10" y1="50" x2="78.2" y2="50" stroke="#FFFFFF" strokeWidth="1.0" />
        <line x1="141.8" y1="50" x2="210" y2="50" stroke="#FFFFFF" strokeWidth="1.0" />
        <line x1="110" y1="7" x2="110" y2="93" stroke="#FDE047" strokeWidth="1.8" strokeDasharray="3,1" />
        <circle cx="110" cy="7.5" r="1.8" fill="#FEF08A" />
        <circle cx="110" cy="92.5" r="1.8" fill="#FEF08A" />
        <rect x="108.8" y="46.5" width="2.4" height="7" fill="#FFFFFF" rx="0.5" />
      </svg>
    )
  }

  // -------------------------------------------------------------
  // 3. BÓNG ĐÁ (FOOTBALL) — VFF / FIFA SÂN 7: 50.0m × 30.0m
  // -------------------------------------------------------------
  if (sport === 'football') {
    if (showDimensions) {
      return (
        <svg
          width={width}
          height={height}
          viewBox="0 0 680 420"
          style={{ width: '100%', height: 'auto', display: 'block', background: '#0F172A', borderRadius: '12px', ...style }}
        >
          <defs>
            <linearGradient id="fbGrassDark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#15803D" />
              <stop offset="100%" stopColor="#166534" />
            </linearGradient>
            <linearGradient id="fbGrassLight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#16A34A" />
              <stop offset="100%" stopColor="#15803D" />
            </linearGradient>
            <pattern id="gridCadFb" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="680" height="420" fill="#0B132B" rx="12" />
          <rect width="680" height="420" fill="url(#gridCadFb)" />

          {/* Vùng ngoài đường pitch */}
          <rect x="64" y="40" width="552" height="342" rx="6" fill="#14532D" stroke="rgba(74, 222, 128, 0.4)" strokeWidth="1" strokeDasharray="4,4" />

          {/* Sân cỏ thi đấu chính: 520px = 50.0m (10.4 px/m), 312px = 30.0m (10.4 px/m) */}
          <rect x="80" y="55" width="520" height="312" rx="2" fill="url(#fbGrassDark)" stroke="#FFFFFF" strokeWidth="2" />
          {/* Các dải cỏ so le như sân vận động thật */}
          {[1, 3, 5, 7, 9].map((i) => (
            <rect key={i} x={80 + i * 52} y="55" width="52" height="312" fill="url(#fbGrassLight)" opacity="0.3" />
          ))}

          {/* Đường giữa sân & vòng tròn tâm R=6.0m (62.4px) */}
          <line x1="340" y1="55" x2="340" y2="367" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="340" cy="211" r="62.4" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="340" cy="211" r="3" fill="#FFFFFF" />

          {/* Vòng cấm địa (Penalty Box): 16.5m × 13.0m (171.6px × 135.2px) */}
          {/* Trái */}
          <rect x="80" y="125.2" width="135.2" height="171.6" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="173.6" cy="211" r="3" fill="#FFFFFF" />
          <path d="M 215.2 165 A 62.4 62.4 0 0 1 215.2 257" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
          {/* Khung thành trái (6.0m × 2.1m -> 62.4px) */}
          <rect x="64" y="179.8" width="16" height="62.4" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />

          {/* Phải */}
          <rect x="464.8" y="125.2" width="135.2" height="171.6" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="506.4" cy="211" r="3" fill="#FFFFFF" />
          <path d="M 464.8 165 A 62.4 62.4 0 0 0 464.8 257" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
          {/* Khung thành phải */}
          <rect x="600" y="179.8" width="16" height="62.4" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />

          {/* 4 Cung phạt góc R=1.0m (10.4px) */}
          <path d="M 80 65.4 A 10.4 10.4 0 0 1 90.4 55" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M 80 356.6 A 10.4 10.4 0 0 0 90.4 367" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M 600 65.4 A 10.4 10.4 0 0 0 589.6 55" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M 600 356.6 A 10.4 10.4 0 0 1 589.6 367" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />

          {/* Chú thích thông số trên sân */}
          <text x="340" y="195" fill="rgba(255,255,255,0.8)" fontSize="9.5" fontWeight="bold" textAnchor="middle">VÒNG TRÒN TRUNG TÂM</text>
          <text x="340" y="235" fill="#FDE047" fontSize="9" textAnchor="middle">BÁN KÍNH R = 6.0M</text>
          <text x="145" y="145" fill="rgba(255,255,255,0.85)" fontSize="9" textAnchor="middle">VÒNG CẤM 16.5M × 13.0M</text>
          <text x="173.6" y="232" fill="#FDE047" fontSize="8.5" textAnchor="middle">CHẤM 9M</text>

          {/* KÍCH THƯỚC QUY CHUẨN */}
          {/* Chiều dài 50.0m */}
          <line x1="80" y1="26" x2="600" y2="26" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="80" y1="20" x2="80" y2="32" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="600" y1="20" x2="600" y2="32" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="340" y="21" fill="#38BDF8" fontSize="11" fontWeight="bold" textAnchor="middle" fontFamily="monospace">50.0m (Tiêu chuẩn sân 7 người VFF / FIFA)</text>

          {/* Chiều rộng 30.0m */}
          <line x1="40" y1="55" x2="40" y2="367" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="34" y1="55" x2="46" y2="55" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="34" y1="367" x2="46" y2="367" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="30" y="211" fill="#38BDF8" fontSize="10.5" fontWeight="bold" textAnchor="middle" transform="rotate(-90 30 211)" fontFamily="monospace">30.0m (Chiều rộng sân)</text>

          {/* Phía dưới: thông số khung thành */}
          <text x="340" y="398" fill="#FACC15" fontSize="9.5" fontWeight="bold" textAnchor="middle">
            KHUNG THÀNH: 6.0M × 2.1M • ĐIỂM PHẠT ĐỀN CÁCH GÔN: 9.0M • CỎ MONOFILAMENT 50MM
          </text>
        </svg>
      )
    }

    // Thumbnail mode
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 220 132"
        style={{ borderRadius: '8px', display: 'block', flexShrink: 0, boxShadow: '0 1px 4px rgba(0,0,0,0.18)', ...style }}
        title="Sơ đồ kỹ thuật sân Bóng Đá 7 người chuẩn FIFA / VFF (50m × 30m)"
      >
        <defs>
          <linearGradient id="fbGrassGrad1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#15803D" />
            <stop offset="100%" stopColor="#166534" />
          </linearGradient>
          <linearGradient id="fbGrassGrad2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#16A34A" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="220" height="132" rx="5" fill="#14532D" />
        <rect x="10" y="10" width="200" height="112" rx="2" fill="url(#fbGrassGrad1)" stroke="#FFFFFF" strokeWidth="1.2" />
        {[1, 3, 5, 7].map((i) => (
          <rect key={i} x={10 + i * 25} y="10" width="25" height="112" fill="url(#fbGrassGrad2)" opacity="0.32" />
        ))}
        <line x1="110" y1="10" x2="110" y2="122" stroke="#FFFFFF" strokeWidth="1.1" />
        <circle cx="110" cy="66" r="24" fill="none" stroke="#FFFFFF" strokeWidth="1.1" />
        <circle cx="110" cy="66" r="1.6" fill="#FFFFFF" />
        <rect x="10" y="36" width="28" height="60" fill="none" stroke="#FFFFFF" strokeWidth="1.0" />
        <circle cx="44" cy="66" r="1.4" fill="#FFFFFF" />
        <path d="M 38 52 A 15 15 0 0 1 38 80" fill="none" stroke="#FFFFFF" strokeWidth="0.9" />
        <rect x="4" y="52" width="6" height="28" fill="none" stroke="#FFFFFF" strokeWidth="1.3" />
        <rect x="182" y="36" width="28" height="60" fill="none" stroke="#FFFFFF" strokeWidth="1.0" />
        <circle cx="176" cy="66" r="1.4" fill="#FFFFFF" />
        <path d="M 182 52 A 15 15 0 0 0 182 80" fill="none" stroke="#FFFFFF" strokeWidth="0.9" />
        <rect x="210" y="52" width="6" height="28" fill="none" stroke="#FFFFFF" strokeWidth="1.3" />
        <path d="M 10 16 A 6 6 0 0 1 16 10" fill="none" stroke="#FFFFFF" strokeWidth="0.9" />
        <path d="M 10 116 A 6 6 0 0 0 16 122" fill="none" stroke="#FFFFFF" strokeWidth="0.9" />
        <path d="M 210 16 A 6 6 0 0 0 204 10" fill="none" stroke="#FFFFFF" strokeWidth="0.9" />
        <path d="M 210 116 A 6 6 0 0 1 204 122" fill="none" stroke="#FFFFFF" strokeWidth="0.9" />
      </svg>
    )
  }

  // -------------------------------------------------------------
  // 4. BÓNG RỔ (BASKETBALL) — FIBA STANDARD: 28.0m × 15.0m
  // -------------------------------------------------------------
  if (sport === 'basketball') {
    if (showDimensions) {
      return (
        <svg
          width={width}
          height={height}
          viewBox="0 0 680 390"
          style={{ width: '100%', height: 'auto', display: 'block', background: '#0F172A', borderRadius: '12px', ...style }}
        >
          <defs>
            <linearGradient id="hardwoodCad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EA580C" />
              <stop offset="50%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#C2410C" />
            </linearGradient>
            <linearGradient id="paintCadGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9A3412" />
              <stop offset="100%" stopColor="#7C2D12" />
            </linearGradient>
            <pattern id="gridCadBb" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="680" height="390" fill="#0B132B" rx="12" />
          <rect width="680" height="390" fill="url(#gridCadBb)" />

          {/* Vùng ngoài đường biên */}
          <rect x="64" y="40" width="552" height="308" rx="6" fill="#78350F" stroke="rgba(251, 146, 60, 0.4)" strokeWidth="1" strokeDasharray="4,4" />

          {/* Sân bóng rổ chính FIBA: 520px = 28.0m (18.57 px/m), 278.5px = 15.0m (18.57 px/m) */}
          <rect x="80" y="55" width="520" height="278.5" rx="2" fill="url(#hardwoodCad)" stroke="#FFFFFF" strokeWidth="2" />

          {/* Đường giữa sân & vòng tròn tâm R=1.80m (33.4px) */}
          <line x1="340" y1="55" x2="340" y2="333.5" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="340" cy="194.25" r="33.4" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />

          {/* VÙNG NÉM PHẠT (KEY / PAINT): 5.80m × 4.90m (107.7px × 91.0px) */}
          {/* Trái */}
          <rect x="80" y="148.75" width="107.7" height="91" fill="url(#paintCadGrad)" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="187.7" cy="194.25" r="33.4" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeDasharray="4,3" />
          {/* Cung 3 điểm FIBA trái (R=6.75m ~ 125.3px từ tâm rổ x=109.2) */}
          <path d="M 80 71.7 L 126 71.7 A 125.3 125.3 0 0 1 126 316.8 L 80 316.8" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
          {/* Bảng rổ & Vành rổ trái */}
          <line x1="102.3" y1="177" x2="102.3" y2="211.5" stroke="#FFFFFF" strokeWidth="3.5" />
          <circle cx="109.2" cy="194.25" r="5" fill="none" stroke="#F97316" strokeWidth="2" />

          {/* Phải */}
          <rect x="492.3" y="148.75" width="107.7" height="91" fill="url(#paintCadGrad)" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="492.3" cy="194.25" r="33.4" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeDasharray="4,3" />
          {/* Cung 3 điểm FIBA phải */}
          <path d="M 600 71.7 L 554 71.7 A 125.3 125.3 0 0 0 554 316.8 L 600 316.8" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
          {/* Bảng rổ & Vành rổ phải */}
          <line x1="577.7" y1="177" x2="577.7" y2="211.5" stroke="#FFFFFF" strokeWidth="3.5" />
          <circle cx="490.8" cy="194.25" r="5" fill="none" stroke="#F97316" strokeWidth="2" />

          {/* Chú thích kỹ thuật */}
          <text x="340" y="180" fill="rgba(255,255,255,0.85)" fontSize="9" fontWeight="bold" textAnchor="middle">VÒNG TRÒN GIỮA SÂN</text>
          <text x="340" y="215" fill="#FDE047" fontSize="8.5" textAnchor="middle">ĐƯỜNG KÍNH 3.60M (R=1.80M)</text>
          <text x="133.8" y="198" fill="#FFFFFF" fontSize="9" fontWeight="bold" textAnchor="middle">THE KEY (5.8M × 4.9M)</text>
          <text x="210" y="95" fill="#FDE047" fontSize="9" textAnchor="middle">CUNG 3 ĐIỂM FIBA (R = 6.75M)</text>

          {/* KÍCH THƯỚC QUY CHUẨN */}
          <line x1="80" y1="26" x2="600" y2="26" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="80" y1="20" x2="80" y2="32" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="600" y1="20" x2="600" y2="32" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="340" y="21" fill="#38BDF8" fontSize="11" fontWeight="bold" textAnchor="middle" fontFamily="monospace">28.0m (Quy chuẩn FIBA Official)</text>

          <line x1="40" y1="55" x2="40" y2="333.5" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="34" y1="55" x2="46" y2="55" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="34" y1="333.5" x2="46" y2="333.5" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="30" y="194" fill="#38BDF8" fontSize="10.5" fontWeight="bold" textAnchor="middle" transform="rotate(-90 30 194)" fontFamily="monospace">15.0m (Chiều rộng)</text>

          <text x="340" y="368" fill="#FACC15" fontSize="9.5" fontWeight="bold" textAnchor="middle">
            VÀNH RỔ CAO 3.05M • BẢNG KÍNH 1.80M × 1.05M • SÀN GỖ PHONG MAPLE CAO CẤP
          </text>
        </svg>
      )
    }

    // Thumbnail mode
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 220 118"
        style={{ borderRadius: '8px', display: 'block', flexShrink: 0, boxShadow: '0 1px 4px rgba(0,0,0,0.18)', ...style }}
        title="Sơ đồ kỹ thuật sân Bóng Rổ chuẩn FIBA (28.0m × 15.0m)"
      >
        <defs>
          <linearGradient id="hardwoodGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EA580C" />
            <stop offset="50%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
          <linearGradient id="paintAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9A3412" />
            <stop offset="100%" stopColor="#7C2D12" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="220" height="118" rx="5" fill="#78350F" />
        <rect x="10" y="10" width="200" height="98" rx="2" fill="url(#hardwoodGrad)" stroke="#FFFFFF" strokeWidth="1.2" />
        <line x1="110" y1="10" x2="110" y2="108" stroke="#FFFFFF" strokeWidth="1.1" />
        <circle cx="110" cy="59" r="16" fill="none" stroke="#FFFFFF" strokeWidth="1.1" />
        <rect x="10" y="41.5" width="41.4" height="35" fill="url(#paintAreaGrad)" stroke="#FFFFFF" strokeWidth="1.0" />
        <circle cx="51.4" cy="59" r="12.8" fill="none" stroke="#FFFFFF" strokeWidth="1.0" strokeDasharray="3,2" />
        <path d="M 10 22 L 28 22 A 48.2 48.2 0 0 1 28 96 L 10 96" fill="none" stroke="#FFFFFF" strokeWidth="1.1" />
        <line x1="18.5" y1="51" x2="18.5" y2="67" stroke="#FFFFFF" strokeWidth="2.4" />
        <circle cx="21.2" cy="59" r="3.2" fill="none" stroke="#F97316" strokeWidth="1.4" />
        <rect x="168.6" y="41.5" width="41.4" height="35" fill="url(#paintAreaGrad)" stroke="#FFFFFF" strokeWidth="1.0" />
        <circle cx="168.6" cy="59" r="12.8" fill="none" stroke="#FFFFFF" strokeWidth="1.0" strokeDasharray="3,2" />
        <path d="M 210 22 L 192 22 A 48.2 48.2 0 0 0 192 96 L 210 96" fill="none" stroke="#FFFFFF" strokeWidth="1.1" />
        <line x1="201.5" y1="51" x2="201.5" y2="67" stroke="#FFFFFF" strokeWidth="2.4" />
        <circle cx="198.8" cy="59" r="3.2" fill="none" stroke="#F97316" strokeWidth="1.4" />
      </svg>
    )
  }

  // -------------------------------------------------------------
  // 5. TENNIS — ITF GRAND SLAM STANDARD: 23.77m × 10.97m (8.23m Đơn)
  // -------------------------------------------------------------
  if (sport === 'tennis') {
    if (showDimensions) {
      return (
        <svg
          width={width}
          height={height}
          viewBox="0 0 680 340"
          style={{ width: '100%', height: 'auto', display: 'block', background: '#0F172A', borderRadius: '12px', ...style }}
        >
          <defs>
            <linearGradient id="tennisOuterCad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#15803D" />
              <stop offset="100%" stopColor="#14532D" />
            </linearGradient>
            <linearGradient id="tennisInnerCad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#1E40AF" />
            </linearGradient>
            <pattern id="gridCadTn" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="680" height="340" fill="#0B132B" rx="12" />
          <rect width="680" height="340" fill="url(#gridCadTn)" />

          {/* Vùng ngoài sân DecoTurf Green */}
          <rect x="64" y="40" width="552" height="260" rx="6" fill="url(#tennisOuterCad)" stroke="rgba(74, 222, 128, 0.4)" strokeWidth="1" strokeDasharray="4,4" />

          {/* Sân thi đấu chính US Open Blue: 520px = 23.77m (21.88 px/m), 240px = 10.97m (21.88 px/m) */}
          <rect x="80" y="50" width="520" height="240" rx="2" fill="url(#tennisInnerCad)" stroke="#FFFFFF" strokeWidth="2" />

          {/* Hành lang đánh đôi (Doubles Alleys: 1.37m ~ 30px mỗi bên) */}
          <line x1="80" y1="80" x2="600" y2="80" stroke="#FFFFFF" strokeWidth="1.6" />
          <line x1="80" y1="260" x2="600" y2="260" stroke="#FFFFFF" strokeWidth="1.6" />

          {/* Vạch giao bóng (Service lines cách lưới 6.40m ~ 140px) */}
          <line x1="200" y1="80" x2="200" y2="260" stroke="#FFFFFF" strokeWidth="1.8" />
          <line x1="480" y1="80" x2="480" y2="260" stroke="#FFFFFF" strokeWidth="1.8" />

          {/* Vạch chữ T trung tâm (Center service line) */}
          <line x1="200" y1="170" x2="480" y2="170" stroke="#FFFFFF" strokeWidth="1.8" />

          {/* Dấu tâm Baseline (Center marks) */}
          <line x1="80" y1="170" x2="90" y2="170" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="590" y1="170" x2="600" y2="170" stroke="#FFFFFF" strokeWidth="2" />

          {/* Lưới Tennis tại tâm x=340 */}
          <line x1="340" y1="42" x2="340" y2="298" stroke="#FDE047" strokeWidth="3" strokeDasharray="3,1.5" />
          <circle cx="340" cy="44" r="4.5" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
          <circle cx="340" cy="296" r="4.5" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
          {/* Đai tâm (Center Strap 0.914m) */}
          <rect x="337" y="162" width="6" height="16" fill="#FFFFFF" rx="1.5" />

          {/* Chú thích các ô giao bóng */}
          <text x="270" y="130" fill="rgba(255,255,255,0.85)" fontSize="9.5" fontWeight="bold" textAnchor="middle">DEUCE COURT</text>
          <text x="270" y="215" fill="rgba(255,255,255,0.85)" fontSize="9.5" fontWeight="bold" textAnchor="middle">AD COURT</text>
          <text x="410" y="130" fill="rgba(255,255,255,0.85)" fontSize="9.5" fontWeight="bold" textAnchor="middle">AD COURT</text>
          <text x="410" y="215" fill="rgba(255,255,255,0.85)" fontSize="9.5" fontWeight="bold" textAnchor="middle">DEUCE COURT</text>
          <text x="140" y="68" fill="#FDE047" fontSize="8" textAnchor="middle">HÀNH LANG ĐÔI 1.37M</text>

          {/* KÍCH THƯỚC QUY CHUẨN */}
          <line x1="80" y1="24" x2="600" y2="24" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="80" y1="18" x2="80" y2="30" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="600" y1="18" x2="600" y2="30" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="340" y="19" fill="#38BDF8" fontSize="11" fontWeight="bold" textAnchor="middle" fontFamily="monospace">23.77m (78 ft) — Chuẩn ITF Grand Slam</text>

          <line x1="45" y1="50" x2="45" y2="290" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="39" y1="50" x2="51" y2="50" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="39" y1="290" x2="51" y2="290" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="35" y="170" fill="#38BDF8" fontSize="10.5" fontWeight="bold" textAnchor="middle" transform="rotate(-90 35 170)" fontFamily="monospace">10.97m Đôi / 8.23m Đơn</text>

          {/* Phía dưới: Vạch giao bóng 6.40m */}
          <line x1="200" y1="312" x2="340" y2="312" stroke="#FDE047" strokeWidth="1" />
          <text x="270" y="324" fill="#FDE047" fontSize="9" textAnchor="middle">6.40m (21 ft cách lưới)</text>

          <line x1="340" y1="312" x2="480" y2="312" stroke="#FDE047" strokeWidth="1" />
          <text x="410" y="324" fill="#FDE047" fontSize="9" textAnchor="middle">6.40m (21 ft cách lưới)</text>

          <text x="340" y="38" fill="#FACC15" fontSize="8.5" fontWeight="bold" textAnchor="middle">
            LƯỚI: CỘT BIÊN 1.07M • TÂM LƯỚI (STRAP) 0.914M • MẶT DECOTURF
          </text>
        </svg>
      )
    }

    // Thumbnail mode
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 220 102"
        style={{ borderRadius: '8px', display: 'block', flexShrink: 0, boxShadow: '0 1px 4px rgba(0,0,0,0.18)', ...style }}
        title="Sơ đồ kỹ thuật sân Tennis chuẩn ITF Grand Slam (23.77m × 10.97m)"
      >
        <defs>
          <linearGradient id="tennisOuterGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#15803D" />
            <stop offset="100%" stopColor="#14532D" />
          </linearGradient>
          <linearGradient id="tennisInnerGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1D4ED8" />
            <stop offset="100%" stopColor="#1E40AF" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="220" height="102" rx="5" fill="url(#tennisOuterGrad)" />
        <rect x="10" y="10" width="200" height="82" fill="url(#tennisInnerGrad)" stroke="#FFFFFF" strokeWidth="1.3" />
        <line x1="10" y1="20.2" x2="210" y2="20.2" stroke="#FFFFFF" strokeWidth="0.9" />
        <line x1="10" y1="81.8" x2="210" y2="81.8" stroke="#FFFFFF" strokeWidth="0.9" />
        <line x1="110" y1="8" x2="110" y2="94" stroke="#FDE047" strokeWidth="1.8" strokeDasharray="3,1" />
        <circle cx="110" cy="8.5" r="1.8" fill="#FEF08A" />
        <circle cx="110" cy="93.5" r="1.8" fill="#FEF08A" />
        <rect x="108.8" y="47.5" width="2.4" height="7" fill="#FFFFFF" rx="0.5" />
        <line x1="56.2" y1="20.2" x2="56.2" y2="81.8" stroke="#FFFFFF" strokeWidth="1.0" />
        <line x1="163.8" y1="20.2" x2="163.8" y2="81.8" stroke="#FFFFFF" strokeWidth="1.0" />
        <line x1="56.2" y1="51" x2="163.8" y2="51" stroke="#FFFFFF" strokeWidth="1.0" />
        <line x1="10" y1="51" x2="14" y2="51" stroke="#FFFFFF" strokeWidth="1.2" />
        <line x1="206" y1="51" x2="210" y2="51" stroke="#FFFFFF" strokeWidth="1.2" />
      </svg>
    )
  }

  return null
}

// Ảnh minh họa theo môn (chỉ để trang trí khi cơ sở / đơn chưa có ảnh). Tên, emoji, màu môn lấy từ danh mục môn của BE.
const SPORT_IMG = {
  badminton: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=320&h=320&fit=crop',
  pickleball: 'https://images.unsplash.com/photo-1693142518820-78d7a05f1546?w=320&h=320&fit=crop',
  football: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=320&h=320&fit=crop',
  basketball: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=320&h=320&fit=crop',
  tennis: 'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?w=320&h=320&fit=crop',
}
// Tên môn của BE -> khóa môn (cùng khóa với danh mục môn); không nhận ra môn thì trả null, không đoán
const sportKeyOf = (name = '') => categoryToSportKey(name)
const sportMeta = (sport) => ({ ...sportMetaOf(sport), img: SPORT_IMG[sport] || '/sports-bg.jpg' })
// Chuyển 1 cơ sở thành thẻ "Gợi ý sân". Nhận cả 2 dạng dữ liệu của BE:
// - FacilityResponse (GET /facilities): có courts[] (categoryName, defaultPrice), images/imageItems
// - FacilitySearchItemResponse (GET /facilities/search): có sports[], minPrice, courtCount, thumbnailUrl
const toSuggestedCourt = (fac) => {
  const sportNames = Array.isArray(fac.sports) && fac.sports.length > 0
    ? fac.sports.map((s) => s?.name)
    : (fac.courts || []).map((c) => c.categoryName)
  const sports = Array.from(new Set(sportNames.filter(Boolean).map(sportKeyOf)))
  const sport = sports[0] || null

  const courtPrices = (fac.courts || []).map((c) => Number(c.defaultPrice)).filter((n) => n > 0)
  const minPrice = Number(fac.minPrice) > 0 ? Number(fac.minPrice) : (courtPrices.length ? Math.min(...courtPrices) : 0)
  const courtCount = fac.courtCount ?? fac.courts?.length ?? 0

  const thumb = fac.thumbnailUrl
    || fac.imageItems?.find((img) => img.isThumbnail)?.url
    || fac.images?.[0]
    || sportMeta(sport).img
    || '/sports-bg.jpg'

  return {
    id: fac.id,
    sport,
    sports,
    sportEmoji: sport ? sportMeta(sport).emoji : '',
    slot: fac.openTime && fac.closeTime
      ? `Mở ${String(fac.openTime).slice(0, 5)} - ${String(fac.closeTime).slice(0, 5)}`
      : 'Chưa cập nhật giờ mở cửa',
    dist: fac.district || fac.address?.split(',').slice(-2, -1)[0]?.trim() || '',
    // Khoảng cách (BE chỉ trả khi tìm kèm vị trí người dùng)
    km: fac.distanceKm != null ? `${Number(fac.distanceKm).toFixed(1)} km` : '',
    name: fac.name,
    surface: fac.description || '',
    price: `${minPrice ? `Từ ${minPrice.toLocaleString('vi-VN')} Điểm/h` : 'Liên hệ'}${courtCount > 0 ? ` · ${courtCount} sân` : ''}`,
    courtCount,
    // Chỉ hiện dòng đánh giá khi đã có đánh giá
    rating: fac.reviewCount > 0 ? { avg: fac.averageRating, count: fac.reviewCount } : null,
    img: thumb,
    isFromApi: true,
    rawFacility: fac,
  }
}

const vnd = (n) => `${new Intl.NumberFormat('vi-VN').format(Number(n) || 0)} Điểm`
const whenText = (start, end) => {
  if (!start) return '—'
  const s = new Date(start)
  const minutes = end ? Math.round((new Date(end) - s) / 60000) : 0
  return `${s.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} ${s.toLocaleDateString('vi-VN')}${minutes > 0 ? ` (${minutes} phút)` : ''}`
}

// Đơn đặt sân sắp tới (GET /api/v1/bookings/upcoming) -> thẻ "Trận sắp tới"
const toUpcomingCard = (b) => {
  const sportName = b.sportName || b.categoryName || ''
  const sport = sportKeyOf(sportName)
  const meta = sportMeta(sport)
  const id = String(b.bookingId || b.id || '')
  return {
    id,
    bookingId: id,
    sport,
    sportName: sportName || meta.name || '',
    sportEmoji: meta.emoji,
    sportBadgeBg: meta.bgColor,
    sportBadgeColor: meta.color,
    time: whenText(b.startTime, b.endTime),
    type: [sportName, b.courtName].filter(Boolean).join(' · ') || 'Đặt sân',
    surface: b.bookingStatus || b.status || '',
    deposit: b.totalAmount ? `Tổng tiền: ${vnd(b.totalAmount)}` : '',
    title: [b.facilityName, b.courtName].filter(Boolean).join(' — ') || 'Đơn đặt sân',
    startTime: b.startTime || null,
    address: b.facilityAddress || b.address || '',
    img: b.facilityImageUrl || b.imageUrl || meta.img,
    qrCode: id,
  }
}

// Kèo LFG đang mở (GET /api/v1/lfgs) -> dòng "Kèo đang tìm người"
const toLfgRow = (c) => {
  const sportName = c.sportName || c.sportCategoryName || ''
  const sport = sportKeyOf(sportName)
  const meta = sportMeta(sport)
  return {
    id: String(c.id || c.cardId || ''),
    sport,
    sportName: c.title || sportName || meta.name || '',
    sportEmoji: meta.emoji,
    missing: `Thiếu ${Number(c.remainingSlots) || 0} người`,
    time: [whenText(c.startTime), c.facilityName || c.courtName].filter(Boolean).join(' · '),
    price: `${vnd(c.pricePerPerson ?? c.price)} / người`,
    host: c.hostName ? `Host ${c.hostName}` : '',
    img: meta.img,
    badge: lfgSkillLabel(c.skillLevelTag),
    startTime: c.startTime || null,
    place: c.facilityName || c.courtName || '',
    requireApproval: Boolean(c.requireApproval),
  }
}
const COURTS_PREVIEW = 6
// Vị trí người dùng, chỉ khi trình duyệt ĐÃ được cho phép từ trước (không bật hộp xin quyền ở trang chủ).
// Chưa cho phép / trình duyệt không hỗ trợ / lấy vị trí lỗi → null.
const grantedLocation = async () => {
  try {
    const status = await navigator.permissions?.query({ name: 'geolocation' })
    if (status?.state !== 'granted') return null
    return await getCurrentLocation()
  } catch {
    return null
  }
}
// Cơ sở nổi bật: BE luôn đưa cơ sở đang mua gói quảng bá lên đầu, sau đó gần nhất (có vị trí) hoặc điểm đánh giá cao.
// Lấy 50 (tối đa của BE) để lọc theo môn ở FE vẫn đủ 6 cơ sở.
const loadFeaturedFacilities = async () => {
  const loc = await grantedLocation()
  const params = loc
    ? { SortBy: 'distance', Lat: loc.latitude, Lng: loc.longitude, PageSize: 50 }
    : { SortBy: 'rating', PageSize: 50 }
  return (await searchFacilities(params))?.items || []
}
// "14/12" theo giờ Việt Nam
const vnDayShort = (iso) => new Date(iso).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit' })

// Ghi chú trống cho từng khu; có thể kèm nút "Xem tất cả môn"
function ZoneNote({ children, onShowAll, showAllLabel }) {
  return (
    <div className="hm-note">
      {children}
      {onShowAll && <button type="button" className="hm-btn hm-btn--sm" onClick={onShowAll}>{showAllLabel}</button>}
    </div>
  )
}

function Dashboard() {
  const currentUser = useCurrentUser()
  const standing = usePlayerStanding()
  const navigate = useNavigate()
  // Chuyển trang theo vai trò do ProtectedRoute lo (đọc vai trò thật từ phiên đăng nhập).
  // Không đọc sportnexus_user_role ở đây: giá trị cũ / của tab khác làm /dashboard ↔ /owner/dashboard đá nhau vô hạn.

  const {
    selectedSports,
    toggleSport,
    selectAllSports,
    isSportActive,
    isAllActive,
    SPORTS_LIST,
  } = useSport()

  // Tải danh sách cơ sở thực tế từ API /api/v1/facilities
  const [apiSuggestedCourts, setApiSuggestedCourts] = useState([])
  // Trận sắp tới (GET /api/v1/bookings/upcoming) và kèo LFG đang mở (GET /api/v1/lfgs)
  const [upcomingMatchesData, setUpcomingMatchesData] = useState([])
  const [allLfgMatches, setAllLfgMatches] = useState([])
  // Trạng thái tải / lỗi của từng khu: null = đang tải, '' = xong, chuỗi = lỗi
  const [upcomingStatus, setUpcomingStatus] = useState(null)
  const [lfgStatus, setLfgStatus] = useState(null)
  const [courtsStatus, setCourtsStatus] = useState(null)
  // Tìm kiếm cơ sở thể thao (GET /api/v1/facilities/search)
  const [courtSearchKeyword, setCourtSearchKeyword] = useState('')
  const [isSearchingCourts, setIsSearchingCourts] = useState(false)
  // Trang chủ chỉ hiện vài cơ sở đầu, bấm "Xem tất cả" để mở hết
  // Từ khóa của lần tìm gần nhất (rỗng = đang xem danh sách mặc định)
  const [searchedKeyword, setSearchedKeyword] = useState('')
  // Bấm "Thử lại" thì tăng số này để tải lại đúng khu bị lỗi
  const [upcomingReload, setUpcomingReload] = useState(0)
  const [lfgReload, setLfgReload] = useState(0)
  const [courtsReload, setCourtsReload] = useState(0)

  useEffect(() => {
    let cancelled = false
    getUpcomingBookings()
      .then((list) => enrichPlayerBookings(list))
      .then((list) => {
        if (cancelled) return
        setUpcomingMatchesData(list.map(toUpcomingCard))
        setUpcomingStatus('')
      })
      .catch((err) => !cancelled && setUpcomingStatus(err?.message || 'Không tải được lịch sắp tới.'))
    return () => { cancelled = true }
  }, [upcomingReload])

  useEffect(() => {
    let cancelled = false
    getLfgs({ page: 1, pageSize: 6 })
      .then((res) => {
        if (cancelled) return
        setAllLfgMatches((res?.items || []).map(toLfgRow))
        setLfgStatus('')
      })
      .catch((err) => !cancelled && setLfgStatus(err?.message || 'Không tải được kèo ghép trận.'))
    return () => { cancelled = true }
  }, [lfgReload])

  // 1. Tải danh sách cơ sở ban đầu
  useEffect(() => {
    let isMounted = true
    async function fetchApiFacilities() {
      try {
        const raw = await loadFeaturedFacilities()
        if (!isMounted) return
        if (Array.isArray(raw)) setApiSuggestedCourts(raw.map(toSuggestedCourt))
        setCourtsStatus('')
      } catch (err) {
        if (isMounted) setCourtsStatus(err?.message || 'Không tải được danh sách cơ sở.')
      }
    }
    fetchApiFacilities()
    return () => { isMounted = false }
  }, [courtsReload])

  // 4. Tìm kiếm cơ sở thể thao (GET /api/v1/facilities/search)
  const handleFacilitySearch = async (e) => {
    if (e) e.preventDefault()
    const keyword = courtSearchKeyword.trim()
    if (!keyword) return
    setIsSearchingCourts(true)
    try {
      const searchRes = await searchFacilities({
        Keyword: keyword,
        PageSize: 12,
      })
      const results = searchRes?.items || (Array.isArray(searchRes) ? searchRes : [])
      setApiSuggestedCourts(Array.isArray(results) ? results.map(toSuggestedCourt) : [])
      setCourtsStatus('')
      setSearchedKeyword(keyword)
    } catch (err) {
      toast.error(err?.message || 'Không tìm được cơ sở, vui lòng thử lại.')
    } finally {
      setIsSearchingCourts(false)
    }
  }

  const clearFacilitySearch = () => {
    setCourtSearchKeyword('')
    setSearchedKeyword('')
    setCourtsStatus(null)
    loadFeaturedFacilities()
      .then((all) => Array.isArray(all) && setApiSuggestedCourts(all.map(toSuggestedCourt)))
      .then(() => setCourtsStatus(''))
      .catch((err) => setCourtsStatus(err?.message || 'Không tải lại được danh sách cơ sở.'))
  }

  // Lọc dữ liệu theo môn đang chọn (dữ liệu lấy từ API, không dùng dữ liệu giả)
  const filteredUpcomingMatches = upcomingMatchesData.filter((m) => isSportActive(m.sport))
  const filteredLfgMatches = allLfgMatches.filter((m) => isSportActive(m.sport))
  const filteredCourts = apiSuggestedCourts.filter((c) => {
    if (Array.isArray(c.sports) && c.sports.length > 0) {
      return c.sports.some((s) => isSportActive(s))
    }
    // Cơ sở chưa có sân con / chưa có môn: chỉ hiện khi xem tất cả môn
    return isAllActive
  })

  const showAllLabel = `Xem tất cả ${SPORTS_LIST.length} môn`
  const emptyFilterAction = isAllActive ? null : selectAllSports
  // Trận gần nhất lên khối "Trận sắp tới", các trận sau xem ở trang Vé QR
  const nextMatch = filteredUpcomingMatches[0]
  // Mặc định chỉ 6 cơ sở nổi bật; đang tìm theo từ khóa thì hiện đủ kết quả
  const visibleCourts = searchedKeyword ? filteredCourts : filteredCourts.slice(0, COURTS_PREVIEW)
  // Hero: đúng 1 môn đang chọn thì dùng ảnh môn đó, còn lại dùng ảnh chung
  const singleSport = !isAllActive && selectedSports.length === 1 ? selectedSports[0] : null
  const heroKey = singleSport && HERO_IMG[singleSport] ? singleSport : 'all'
  const facilityLink = (c) => ({ pathname: '/court', search: `?facilityId=${encodeURIComponent(c.id)}` })

  return (
    <div className="snx-page hm-page">
      {/* Hero tràn mép (ngoài khung hm-wrap): ảnh nền theo môn đang chọn, lời chào, trận sắp tới, lối tắt có ảnh, lọc môn */}
      <section className="hm-hero" aria-label="Lời chào">
        {/* key theo môn để ảnh mới hiện dần lên mỗi lần đổi môn */}
        <img key={heroKey} className="hm-hero-photo" src={HERO_IMG[heroKey] || HERO_IMG.all} alt="" />
        <div className="hm-hero-inner">
          <div className="hm-hero-copy">
            <h1>
              Chào {currentUser.name || 'bạn'},<br />
              <em>hôm nay chơi gì?</em>
            </h1>
            <p className="hm-hero-sub">
              {nextMatch ? (
                `Bạn có ${filteredUpcomingMatches.length} trận sắp tới. Nhớ mở vé QR khi đến sân.`
              ) : (
                <>Một chạm đặt sân, một chạm vào kèo. Phần còn lại là mồ hôi.<br />Đừng để cây vợt bám bụi. Ra sân thôi!</>
              )}
            </p>
          </div>

          {/* Trận sắp tới gần nhất (chỉ hiện khi có trận) */}
          {nextMatch && (
            <div className="hm-hero-next" aria-label="Trận sắp tới của bạn">
              <span className="hm-hero-next-label">Trận sắp tới{nextMatch.sportName ? ` · ${nextMatch.sportName}` : ''}</span>
              <strong className="hm-hero-next-time">
                {nextMatch.startTime ? `${vnClock(nextMatch.startTime)} · ${vnDayLabel(nextMatch.startTime)}` : nextMatch.time}
              </strong>
              <span className="hm-hero-next-place">{nextMatch.title}</span>
              {(nextMatch.address || nextMatch.deposit) && (
                <span className="hm-hero-next-meta">{[nextMatch.address, nextMatch.deposit].filter(Boolean).join(' · ')}</span>
              )}
              <div className="hm-hero-next-actions">
                <button
                  type="button"
                  className="hm-btn hm-btn--sm hm-btn--light"
                  onClick={() => navigate(`/qr-pass?type=booking&bookingId=${encodeURIComponent(nextMatch.bookingId)}`)}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">qr_code_2</span>
                  Mở mã QR check-in
                </button>
                {filteredUpcomingMatches.length > 1 && (
                  <Link className="hm-hero-next-more" to="/qr-pass">Xem cả {filteredUpcomingMatches.length} trận</Link>
                )}
              </div>
            </div>
          )}

          {/* Lối tắt dạng thẻ có ảnh */}
          <nav className="hm-quick" aria-label="Lối tắt">
            {QUICK_LINKS.map((q) => (
              <Link key={q.to} className="hm-quick-card" to={q.to}>
                <img className="hm-quick-photo" src={q.img} alt="" loading="lazy" />
                <span className="hm-quick-body">
                  <span className="hm-quick-head">
                    <span className="hm-quick-icon material-symbols-outlined" aria-hidden="true">{q.icon}</span>
                    <span className="hm-quick-title">{q.title}</span>
                    <span className="hm-quick-arrow material-symbols-outlined" aria-hidden="true">arrow_outward</span>
                  </span>
                  <span className="hm-quick-desc">{q.desc}</span>
                </span>
              </Link>
            ))}
          </nav>

          {/* Bộ lọc môn dùng chung (Trang chủ, Đặt sân, Ghép trận): bấm môn để thêm / bỏ, luôn giữ ít nhất 1 môn */}
          <div className="hm-chips hm-hero-chips" role="group" aria-label="Lọc theo môn">
            <button type="button" className="hm-chip" onClick={selectAllSports} aria-pressed={isAllActive}>Tất cả</button>
            {SPORTS_LIST.map((s) => {
              const active = isSportActive(s.key)
              return (
                <button
                  key={s.key}
                  type="button"
                  className="hm-chip"
                  onClick={() => toggleSport(s.key)}
                  aria-pressed={!isAllActive && active}
                  title={isAllActive ? `Chỉ hiển thị ${s.label}` : active ? `Bỏ ${s.label}` : `Thêm ${s.label}`}
                >
                  {s.label}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <div className="hm-wrap">
        {/* Lỗi tải lịch sắp tới: báo ngay dưới hero */}
        {upcomingStatus && (
          <ZoneError onRetry={() => { setUpcomingStatus(null); setUpcomingReload((n) => n + 1) }}>Không tải được lịch sắp tới: {upcomingStatus}</ZoneError>
        )}

        {/* Đơn chia tiền đang chờ góp (mình tạo hoặc được mời) — chỉ hiện khi có */}
        <div className="hm-split">
          <SplitBookings />
        </div>

        {/* Gợi ý theo khảo sát người chơi: kèo phù hợp, sân trống trong giờ rảnh, giải hợp Elo */}
        {/* Elo nằm cạnh gợi ý vì trình độ quyết định gợi ý nào hợp */}
        <HomeRecommendations
          level={(
            <Link className="hm-elo" to="/assessment" title="Elo tạm tính cho tới khi bạn đủ số trận để xếp hạng ổn định. Bấm để xem Elo và khảo sát trình độ.">
              {selectedSports.length === 1
                ? eloText(
                    standing.forSport(selectedSports[0]),
                    SPORTS_LIST.find((s) => s.key === selectedSports[0])?.label || '',
                  )
                : eloText(standing.best)}
            </Link>
          )}
        />

        {/* Tìm sân: tìm cơ sở + thẻ cơ sở có ảnh */}
        <section className="hm-section" aria-label="Tìm sân">
          <div className="hm-head">
            <h2>Tìm sân</h2>
            <Link to="/court-finder">Mở bản đồ sân</Link>
          </div>
          {/* Thanh tìm kiếm nhanh cơ sở theo từ khóa GET /api/v1/facilities/search */}
          <form className="hm-search" onSubmit={handleFacilitySearch} role="search">
            <label className="hm-search-field">
              <span className="material-symbols-outlined" aria-hidden="true">search</span>
              <input
                type="text"
                aria-label="Tìm cơ sở theo địa chỉ"
                placeholder="Tên đường, phường, tỉnh..."
                value={courtSearchKeyword}
                onChange={(e) => setCourtSearchKeyword(e.target.value)}
              />
              {courtSearchKeyword && (
                <button type="button" className="hm-search-clear" onClick={searchedKeyword ? clearFacilitySearch : () => setCourtSearchKeyword('')} aria-label="Xóa từ khóa">
                  <span className="material-symbols-outlined">close</span>
                </button>
              )}
            </label>
            <button type="submit" className="hm-btn hm-btn--primary" disabled={isSearchingCourts || !courtSearchKeyword.trim()}>
              {isSearchingCourts ? 'Đang tìm...' : 'Tìm kiếm'}
            </button>
          </form>
          {searchedKeyword && courtsStatus === '' && filteredCourts.length > 0 && (
            <p className="hm-result-line">
              {filteredCourts.length} cơ sở cho “{searchedKeyword}” ·{' '}
              <button type="button" className="hm-link-btn" onClick={clearFacilitySearch}>Xóa tìm kiếm</button>
            </p>
          )}

          {courtsStatus === null ? (
            <div className="hm-cards" aria-busy="true">
              <div className="hm-skeleton" style={{ height: 280 }} /><div className="hm-skeleton" style={{ height: 280 }} /><div className="hm-skeleton" style={{ height: 280 }} />
            </div>
          ) : courtsStatus ? (
            <ZoneError onRetry={() => { setCourtsStatus(null); setCourtsReload((n) => n + 1) }}>Không tải được danh sách cơ sở: {courtsStatus}</ZoneError>
          ) : filteredCourts.length === 0 ? (
            searchedKeyword && apiSuggestedCourts.length === 0 ? (
              <div className="hm-note">
                Không tìm thấy cơ sở nào cho “{searchedKeyword}”. Thử tên đường hoặc phường khác, hoặc xem trên bản đồ.
                <div className="hm-note-actions">
                  <button type="button" className="hm-btn hm-btn--sm" onClick={clearFacilitySearch}>Xóa tìm kiếm</button>
                  <Link className="hm-btn hm-btn--sm hm-btn--ghost" to="/court-finder">Mở bản đồ sân</Link>
                </div>
              </div>
            ) : (
              <ZoneNote onShowAll={emptyFilterAction} showAllLabel={showAllLabel}>Không có cơ sở nào cho môn đang chọn.</ZoneNote>
            )
          ) : (
            <>
              <div className="hm-cards hm-cards--facility">
                {visibleCourts.map((c) => {
                  const bookable = Boolean(c.rawFacility) && c.courtCount > 0
                  return (
                    <article key={c.id} className="hm-card hm-card--facility">
                      <Link to={facilityLink(c)} state={{ facility: c.rawFacility, facilityId: c.id }} tabIndex={-1} aria-hidden="true">
                        <img className="hm-card-photo" src={c.img} alt="" loading="lazy" />
                      </Link>
                      <div className="hm-card-body">
                        {c.sports.length > 0 && (
                          <div className="hm-tags">
                            {c.sports.map((k) => (
                              <span key={k} className="hm-tag" style={sportStyle(k)}>
                                {SPORTS_LIST.find((s) => s.key === k)?.label || sportMetaOf(k).shortName || 'Môn khác'}
                              </span>
                            ))}
                          </div>
                        )}
                        <Link className="hm-card-title hm-card-link" to={facilityLink(c)} state={{ facility: c.rawFacility, facilityId: c.id }}>{c.name}</Link>
                        <span className="hm-card-meta">{[c.km, c.dist, c.slot].filter(Boolean).join(' · ')}</span>
                        {c.rating && (
                          <span className="hm-card-meta hm-rating">
                            <span className="material-symbols-outlined" aria-hidden="true">star</span>
                            {c.rating.avg} ({c.rating.count} đánh giá)
                          </span>
                        )}
                        {facilityDiscountPercent(c.rawFacility) > 0 && (
                          <div><BulkDiscountBadge percent={facilityDiscountPercent(c.rawFacility)} /></div>
                        )}
                        <div className="hm-card-foot">
                          <span className="hm-card-price">{c.price}</span>
                          {bookable ? (
                            <button
                              type="button"
                              className="hm-btn hm-btn--sm hm-btn--primary"
                              onClick={() => navigate('/court', { state: { facility: c.rawFacility, facilityId: c.id } })}
                            >
                              Đặt sân
                            </button>
                          ) : (
                            <Link className="hm-btn hm-btn--sm hm-btn--ghost" to={facilityLink(c)} state={{ facility: c.rawFacility, facilityId: c.id }}>Xem cơ sở</Link>
                          )}
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
              {!searchedKeyword && filteredCourts.length > COURTS_PREVIEW && (
                <Link className="hm-btn hm-btn--ghost hm-more" to="/court-finder">Xem thêm sân trên bản đồ</Link>
              )}
            </>
          )}
        </section>

        {/* Kèo LFG đang mở */}
        <section className="hm-section" aria-label="Kèo đang thiếu người">
          <div className="hm-head">
            <h2>Kèo đang thiếu người</h2>
            <Link to="/community">Xem tất cả kèo</Link>
          </div>
          {lfgStatus === null ? (
            <div className="hm-rows" aria-busy="true"><div className="hm-skeleton" style={{ height: 86 }} /><div className="hm-skeleton" style={{ height: 86 }} /></div>
          ) : lfgStatus ? (
            <ZoneError onRetry={() => { setLfgStatus(null); setLfgReload((n) => n + 1) }}>Không tải được kèo ghép trận: {lfgStatus}</ZoneError>
          ) : filteredLfgMatches.length === 0 ? (
            <ZoneNote onShowAll={emptyFilterAction} showAllLabel={showAllLabel}>
              {allLfgMatches.length > 0 ? `Không có kèo nào cho môn đang chọn trong ${allLfgMatches.length} kèo mới nhất.` : 'Chưa có kèo nào đang mở.'}
            </ZoneNote>
          ) : (
            <div className="hm-rows">
              {filteredLfgMatches.map((m) => {
                return (
                  <div key={m.id} className="hm-row" style={sportStyle(m.sport)}>
                    <div className="hm-row-time">
                      <strong>{m.startTime ? vnClock(m.startTime) : '—'}</strong>
                      {m.startTime && <span>{vnDayShort(m.startTime)}</span>}
                    </div>
                    <div className="hm-row-main">
                      <strong className="hm-row-title">
                        {m.sportName} <span className="hm-badge hm-badge--short">{m.missing}</span>
                      </strong>
                      <span className="hm-card-meta">{[m.place, m.price, m.badge].filter(Boolean).join(' · ')}</span>
                    </div>
                    <button type="button" className="hm-btn hm-btn--sm" onClick={() => navigate(`/flash-claim?cardId=${encodeURIComponent(m.id)}`)}>
                      {m.requireApproval ? 'Xin vào' : 'Vào kèo'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default Dashboard
