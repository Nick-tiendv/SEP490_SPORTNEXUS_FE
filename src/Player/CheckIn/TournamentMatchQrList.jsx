import { QRCodeSVG } from 'qrcode.react'

// Mã QR từng trận của vé giải (matches[] của GET /tournaments/{id}/qr-ticket, cập nhật BE 01/12/2026).
// status: ACTIVE (chờ điểm danh) · CHECKED_IN (làm mờ) · FINISHED / CANCELLED (ẩn mã). startTime null = chưa xếp lịch.
const timeText = (start, end) => {
  if (!start) return 'Chưa xếp lịch'
  const opt = { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }
  const day = new Date(start).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
  const from = new Date(start).toLocaleTimeString('vi-VN', opt)
  return end ? `${from} - ${new Date(end).toLocaleTimeString('vi-VN', opt)}, ${day}` : `${from}, ${day}`
}

const STATUS = {
  ACTIVE: ['Chờ điểm danh', 'snx-badge--blue'],
  CHECKED_IN: ['Đã điểm danh', 'snx-badge--green'],
  FINISHED: ['Đã kết thúc', 'snx-badge--gray'],
  CANCELLED: ['Đã hủy', 'snx-badge--red'],
}

function MatchQr({ match }) {
  const status = String(match.status || '').toUpperCase()
  const [label, badge] = STATUS[status] || [status || '—', 'snx-badge--gray']
  const checkedIn = status === 'CHECKED_IN' || (match.isCheckedIn && status !== 'FINISHED' && status !== 'CANCELLED')
  const showQr = (status === 'ACTIVE' || checkedIn) && match.qrCode
  const title = [match.roundName, match.groupName && `Bảng ${match.groupName}`].filter(Boolean).join(' · ') || 'Trận đấu'
  return (
    <div className="snx-card" style={{ display: 'flex', gap: 14, alignItems: 'center', padding: 14 }}>
      <div style={{ width: 96, height: 96, flexShrink: 0, display: 'grid', placeItems: 'center', background: '#F8FAFC', borderRadius: 12, position: 'relative' }}>
        {showQr ? (
          <div style={{ filter: checkedIn ? 'blur(3px) grayscale(100%)' : 'none', opacity: checkedIn ? 0.3 : 1 }}>
            <QRCodeSVG value={checkedIn ? 'DISABLED-QR-TICKET' : match.qrCode} size={84} level="M" />
          </div>
        ) : (
          <span className="material-symbols-outlined" style={{ color: '#94A3B8', fontSize: 32 }}>
            {status === 'FINISHED' ? 'sports_score' : status === 'CANCELLED' ? 'block' : 'qr_code_2'}
          </span>
        )}
        {checkedIn && (
          <span className="material-symbols-outlined" style={{ position: 'absolute', color: '#15803D', fontSize: 34 }}>check_circle</span>
        )}
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="snx-row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <strong>{title}</strong>
          <span className={`snx-badge ${badge}`}>{label}</span>
        </div>
        {match.opponentName && <div style={{ marginTop: 4 }}>Gặp: {match.opponentName}</div>}
        <div className="snx-muted" style={{ marginTop: 4, fontSize: 13 }}>
          {timeText(match.startTime, match.endTime)}{match.courtName ? ` · ${[match.facilityName, match.courtName].filter(Boolean).join(' – ')}` : ''}
        </div>
        {status === 'ACTIVE' && !match.qrCode && (
          <div className="snx-muted" style={{ marginTop: 4, fontSize: 13 }}>Chưa có mã điểm danh cho trận này.</div>
        )}
      </div>
    </div>
  )
}

export default function TournamentMatchQrList({ matches }) {
  if (!Array.isArray(matches) || matches.length === 0) return null
  return (
    <div className="snx-stack" style={{ gap: 10, marginTop: 16 }}>
      <div>
        <strong>Mã QR từng trận</strong>
        <div className="snx-muted" style={{ fontSize: 13 }}>
          Mỗi trận có một mã riêng. Đưa mã của trận sắp đá cho Ban tổ chức / nhân sự điểm danh quét (mở điểm danh trước giờ trận, bấm sớm hệ thống sẽ báo giờ mở).
        </div>
      </div>
      {matches.map((m) => <MatchQr key={m.matchId} match={m} />)}
    </div>
  )
}
