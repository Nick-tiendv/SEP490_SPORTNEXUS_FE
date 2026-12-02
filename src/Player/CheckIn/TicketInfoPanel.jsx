import { initialsOf, useCurrentUser } from '../../hooks/useCurrentUser.js'
import { eloText, fairPlayScoreOf, usePlayerStanding } from '../../hooks/usePlayerStanding.js'
import '../Booking/Payment/SplitPayment.css'

// Biến màu của SplitPayment.css chỉ khai báo trong .sp-page: khai báo lại cho khung này
const SP_VARS = {
  '--sp-green': '#2f5d12',
  '--sp-green-pill-bg': '#dcfce7',
  '--sp-green-pill-text': '#15803d',
  '--sp-ink': '#111827',
  '--sp-muted': '#6b7280',
  '--sp-subtle': '#9ca3af',
  '--sp-border': 'rgba(47, 93, 18, 0.14)',
}

// Thẻ phẳng (nằm trong khung tab bên phải): bỏ viền / bóng của sp-info-card
const FLAT_CARD = { padding: 0, border: 'none', boxShadow: 'none' }

const TYPE_LABEL = { booking: 'Vé đặt sân', lfg: 'Vé kèo ghép (LFG)', tournament: 'Vé giải đấu' }

// Thông tin vé đang xem, cùng giao diện với vé ở trang thanh toán đặt sân (chỉ hiện dữ liệu vé có thật)
export default function TicketInfoPanel({ ticket, ticketType, statusText }) {
  const currentUser = useCurrentUser()
  const standing = usePlayerStanding()
  const sport = ticket?.sport && ticket.sport !== '—' ? ticket.sport : ''
  const timeText = (ticketType === 'booking' && ticket?.timeRangeLabel) || `${ticket?.startTime || '—'} - ${ticket?.endTime || '—'}`
  const amount = Number(ticket?.escrowAmount) || 0

  return (
    <div className="sp-details-col" style={SP_VARS}>
      <div className="sp-info-card" style={FLAT_CARD}>
        <div className="sp-info-card-header">
          <div className="sp-info-header-title">
            <span className="material-symbols-outlined">person</span>
            <span>Thông Tin Người Chơi</span>
          </div>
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
            <strong>{sport ? eloText(standing.forSport(sport), sport) : eloText(standing.best)}</strong>
          </div>
          <div className="sp-pass-stat-pill">
            <small>ĐIỂM FAIRPLAY</small>
            <strong style={{ color: '#d97706' }}>⭐ {fairPlayScoreOf(standing.fairPlay) ?? '—'}/100</strong>
          </div>
          <div className="sp-pass-stat-pill">
            <small>LOẠI VÉ</small>
            <strong>{TYPE_LABEL[ticketType] || 'Vé'}</strong>
          </div>
        </div>
      </div>

      <div className="sp-info-card" style={FLAT_CARD}>
        <div className="sp-info-card-header">
          <div className="sp-info-header-title">
            <span className="material-symbols-outlined">stadium</span>
            <span>Thông Tin Cụm Sân &amp; Lịch Đã Đặt</span>
          </div>
          {statusText && <span className="sp-badge-default">{statusText.toUpperCase()}</span>}
        </div>

        <div className="sp-court-specs-grid">
          <div className="sp-spec-item sp-spec-full">
            <small>CỤM SÂN THI ĐẤU</small>
            <strong style={{ fontSize: 16 }}>{ticket?.venueName || '—'}</strong>
            <span style={{ fontSize: 12, color: '#6b7280' }}>{ticket?.address || '—'}</span>
          </div>

          <div className="sp-spec-item">
            <small>SÂN</small>
            <strong>{ticket?.courtName || '—'}</strong>
          </div>

          <div className="sp-spec-item">
            <small>MÔN THỂ THAO</small>
            <strong>{sport || '—'}</strong>
          </div>

          <div className="sp-spec-item">
            <small>KHUNG GIỜ THI ĐẤU</small>
            <strong>{timeText}</strong>
            <span style={{ fontSize: 11.5, color: '#6b7280' }}>{ticket?.playDate || '—'}</span>
          </div>

          <div className="sp-spec-item">
            <small>MÃ VÉ</small>
            <strong>#{ticket?.ticketCode || '—'}</strong>
          </div>

          {amount > 0 && (
            <div className="sp-spec-item sp-spec-full" style={{ background: '#f0fdf4', borderColor: '#bbf7d0', padding: '14px 18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#166534' }}>Tổng số Điểm của vé</span>
                <strong className="sp-spec-highlight" style={{ fontSize: '18px', fontWeight: 850, color: '#15803d' }}>
                  {amount.toLocaleString('vi-VN')} Điểm
                </strong>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
