import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApi } from '../../hooks/useApi.js'
import { useSport } from '../Context/sportContext.js'
import { categoryToSportKey } from '../../api/player/facilityApi.js'
import { sportStyle } from '../Context/sportStyle.js'
import { getRecommendedCourts, getRecommendedLfgs, getRecommendedTournaments } from '../../api/player/recommendationApi.js'
import { extractLfgTeamInfo, lfgSkillLabel } from '../../api/player/lfgApi.js'
import { buildPaymentState, vnClock, vnDayLabel } from '../Booking/AIChat/aiRealBooking.js'

// Gợi ý trên trang chủ theo khảo sát người chơi, chia 3 nhóm: kèo phù hợp, sân trống trong giờ rảnh, giải hợp Elo.
// Lọc theo môn đang chọn như các khu khác. Chờ cả 3 yêu cầu xong mới chọn nhóm mặc định để nội dung không nhảy.
const money = (value) => `${new Intl.NumberFormat('vi-VN').format(Number(value) || 0)} Điểm`
const TIER = { AMATEUR: 'Phong trào', SEMI_PRO: 'Bán chuyên', PRO: 'Chuyên nghiệp' }
const when = (iso) => (iso ? `${vnClock(iso)} · ${vnDayLabel(iso)}` : '—')
const sportKeyOf = (name) => categoryToSportKey(name || '')
// Số ngày còn lại tới hạn (làm tròn lên); null nếu không có ngày
const daysLeft = (iso) => {
  const at = new Date(iso).getTime()
  return Number.isFinite(at) ? Math.ceil((at - Date.now()) / 86400000) : null
}

// Lỗi tải của một khu trên Trang chủ + nút "Thử lại" (Dashboard dùng chung)
export function ZoneError({ children, onRetry }) {
  return (
    <div className="hm-note hm-note--error" role="alert">
      <span className="material-symbols-outlined" aria-hidden="true">error</span>
      <div>
        {children}
        <div style={{ marginTop: 10 }}>
          <button type="button" className="hm-btn hm-btn--sm" onClick={onRetry}>Thử lại</button>
        </div>
      </div>
    </div>
  )
}

// Dải đầu thẻ: nền màu môn, tên môn chữ màu đậm (thẻ ngoài đã gắn sportStyle)
function SportBand({ sportName, children }) {
  return (
    <div className="hm-card-band">
      <span className="hm-sport">{sportName || 'Môn khác'}</span>
      {children}
    </div>
  )
}

// Kèo gợi ý (GET /lfgs/recommended → { card, score, reasons[] })
function LfgCard({ item }) {
  const navigate = useNavigate()
  const c = item.card || {}
  const team = extractLfgTeamInfo(c)
  const score = Math.round(Number(item.score) || 0)
  return (
    <article className="hm-card hm-card--sport" style={sportStyle(sportKeyOf(c.sportName))}>
      <SportBand sportName={`${c.sportName || ''}${c.format ? ` · ${c.format}` : ''}`}>
        <span className="hm-badge hm-badge--match" title="Mức phù hợp với hồ sơ và khảo sát của bạn">Hợp {score}%</span>
      </SportBand>
      <div className="hm-card-body">
        <strong className="hm-card-title">{when(c.startTime)}</strong>
        <span className="hm-card-meta">
          {[c.facilityName, c.distanceKm != null && `${Number(c.distanceKm).toFixed(1)} km`, `còn ${c.remainingSlots}/${c.totalSlots} suất`].filter(Boolean).join(' · ')}
        </span>
        <span className="hm-card-meta">
          {[
            c.skillLevelTag && lfgSkillLabel(c.skillLevelTag),
            team.isTeamMatch
              ? `${team.hostTeamName || 'Đội chủ kèo'} vs ${team.challengerTeamName || 'Chờ đối thủ'}`
              : c.hostName && `Chủ kèo ${c.hostName}`,
          ].filter(Boolean).join(' · ')}
        </span>
        {item.reasons?.length > 0 && <span className="hm-card-why">{item.reasons.slice(0, 2).join(' · ')}</span>}
        <div className="hm-card-foot">
          <span className="hm-card-price">{money(c.pricePerPerson)}/người</span>
          <button type="button" className="hm-btn hm-btn--sm hm-btn--primary" onClick={() => navigate(`/flash-claim?cardId=${encodeURIComponent(c.id)}`)}>
            {c.requireApproval ? 'Xin vào kèo' : 'Nhận suất'}
          </button>
        </div>
      </div>
    </article>
  )
}

function CourtCard({ c }) {
  const navigate = useNavigate()
  return (
    <article className="hm-card hm-card--sport" style={sportStyle(sportKeyOf(c.sportName))}>
      <SportBand sportName={c.sportName}>
        {c.distanceKm != null && <span className="hm-badge">{Number(c.distanceKm).toFixed(1)} km</span>}
      </SportBand>
      <div className="hm-card-body">
        <strong className="hm-card-title">{vnClock(c.startTime)} – {vnClock(c.endTime)} · {vnDayLabel(c.startTime)}</strong>
        <span className="hm-card-meta">{[c.facilityName, c.courtName].filter(Boolean).join(' · ')}</span>
        {c.address && <span className="hm-card-meta">{c.address}</span>}
        <div className="hm-card-foot">
          <span className="hm-card-price">{money(c.price)}</span>
          <button type="button" className="hm-btn hm-btn--sm hm-btn--primary" onClick={() => navigate('/split-payment', { state: buildPaymentState(c, c) })}>Đặt ca này</button>
        </div>
      </div>
    </article>
  )
}

// Giải gợi ý: thẻ giống thẻ giải ở trang Giải đấu (TournamentCard). API gợi ý chỉ trả giải đang mở đăng ký,
// không có lệ phí / ảnh nên ô thứ ba là hạng giải. Bấm vào mở chi tiết giải (có nút đăng ký) ở trang Giải đấu.
function TournamentCard({ t, showReason }) {
  const left = t.registrationDeadline ? daysLeft(t.registrationDeadline) : null
  const urgent = left != null && left >= 0 && left <= 3
  const tier = TIER[t.tier] || t.tier
  const to = `/tournament?tournamentId=${encodeURIComponent(t.tournamentId)}`
  const day = (iso) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : 'Chưa công bố')
  return (
    <article className="snx-card snx-stack" style={{ gap: 12, height: '100%' }}>
      <div className="snx-row" style={{ alignItems: 'flex-start' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Link to={to} style={{ color: 'inherit', textDecoration: 'none' }}>
            <h3 className="snx-card-title">{t.name}</h3>
          </Link>
          <p className="snx-card-subtitle" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            {t.sportName && <span className="snx-sport-tag" style={sportStyle(sportKeyOf(t.sportName))}>{t.sportName}</span>}
            <span>{t.facilityName || ''}</span>
          </p>
        </div>
        {urgent
          ? <span className="snx-badge snx-badge--amber">{left === 0 ? 'Hạn đăng ký hôm nay' : `Còn ${left} ngày đăng ký`}</span>
          : <span className="snx-badge snx-badge--green">Đang mở đăng ký</span>}
      </div>
      <dl className="snx-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))', gap: 10, margin: 0, fontSize: 13 }}>
        <div><dt className="snx-muted">Bắt đầu</dt><dd style={{ margin: 0, fontWeight: 600 }}>{day(t.startDate)}</dd></div>
        <div><dt className="snx-muted">Hạn đăng ký</dt><dd style={{ margin: 0, fontWeight: 600 }}>{day(t.registrationDeadline)}</dd></div>
        {tier && <div><dt className="snx-muted">Hạng giải</dt><dd style={{ margin: 0, fontWeight: 600 }}>{tier}</dd></div>}
      </dl>
      {showReason && t.reason && <span className="hm-card-why">{t.reason}</span>}
      <div className="snx-row" style={{ marginTop: 'auto' }}>
        <Link className="snx-btn snx-btn--ghost snx-btn--sm" to={to}><span className="material-symbols-outlined">info</span>Chi tiết</Link>
        <span className="snx-spacer" />
        <Link className="snx-btn snx-btn--primary snx-btn--sm" to={to}>Đăng ký tham gia</Link>
      </div>
    </article>
  )
}

export default function HomeRecommendations({ level }) {
  const { isSportActive, isAllActive, selectAllSports, SPORTS_LIST } = useSport()
  const lfgs = useApi(getRecommendedLfgs, [], { initialData: [] })
  const courts = useApi(() => getRecommendedCourts(8), [], { initialData: [] })
  const tournaments = useApi(() => getRecommendedTournaments(4), [], { initialData: [] })
  const [picked, setPicked] = useState(null)

  // Môn lạ (không nhận ra khóa) chỉ hiện khi xem tất cả môn
  const bySport = (name) => {
    const key = sportKeyOf(name)
    return key ? isSportActive(key) : isAllActive
  }
  const sources = [
    { key: 'lfg', label: 'Kèo hợp bạn', api: lfgs, items: (lfgs.data || []).filter((i) => bySport(i.card?.sportName)).slice(0, 8) },
    { key: 'courts', label: 'Sân trống giờ bạn rảnh', api: courts, items: (courts.data || []).filter((c) => bySport(c.sportName)) },
    { key: 'tournaments', label: 'Giải đấu hợp bạn', api: tournaments, items: (tournaments.data || []).filter((t) => bySport(t.sportName)) },
  ]
  const tabs = sources.filter((s) => !s.api.error && s.items.length > 0)
  const active = tabs.find((t) => t.key === picked) || tabs[0]

  const settled = !lfgs.loading && !courts.loading && !tournaments.loading
  // Đã xong lượt tải đầu: từ đó giữ thẻ đang xem khi bấm Thử lại (không quay về khung đang tải)
  const [hasSettled, setHasSettled] = useState(false)
  if (settled && !hasSettled) setHasSettled(true)
  const failed = sources.filter((s) => s.api.error)
  const hiddenByFilter = !isAllActive && sources.some((s) => !s.api.error && (s.api.data || []).length > 0)
  const errorText = [...new Set(failed.map((s) => s.api.error))].join(' ')
  const retryFailed = () => failed.forEach((s) => s.api.refresh())

  // Lý do giống hệt nhau trên mọi thẻ giải thì nói một lần ở đầu khu
  const tournamentReasons = new Set((active?.key === 'tournaments' ? active.items : []).map((t) => t.reason).filter(Boolean))
  const sharedReason = active?.key === 'tournaments' && active.items.length > 1 && tournamentReasons.size === 1 ? [...tournamentReasons][0] : ''

  return (
    <section className="hm-section" aria-label="Gợi ý cho bạn">
      <div className="hm-head">
        <div className="hm-head-copy">
          <h2>{hasSettled && tabs.length === 1 ? `Gợi ý cho bạn · ${tabs[0].label}` : 'Gợi ý cho bạn'}</h2>
          {level && <p className="hm-level">Gợi ý theo trình của bạn: {level}</p>}
          {sharedReason && <p>{sharedReason}</p>}
        </div>
        {hasSettled && tabs.length > 1 && (
          <div className="hm-tabs" role="group" aria-label="Loại gợi ý">
            {tabs.map((t) => (
              <button key={t.key} type="button" className="hm-tab" aria-pressed={t.key === active.key} onClick={() => setPicked(t.key)}>
                {t.label}<small>{t.items.length}</small>
              </button>
            ))}
          </div>
        )}
      </div>

      {!hasSettled && (
        <div className="hm-cards" aria-busy="true" aria-label="Đang tải gợi ý">
          <div className="hm-skeleton" style={{ height: 210 }} />
          <div className="hm-skeleton" style={{ height: 210 }} />
          <div className="hm-skeleton" style={{ height: 210 }} />
        </div>
      )}

      {settled && !tabs.length && failed.length === sources.length && (
        <ZoneError onRetry={retryFailed}>Không tải được gợi ý: {errorText}</ZoneError>
      )}
      {settled && !tabs.length && failed.length < sources.length && (
        hiddenByFilter ? (
          <div className="hm-note">
            Không có gợi ý nào cho môn đang chọn.
            <button type="button" className="hm-btn hm-btn--sm" onClick={selectAllSports}>Xem tất cả {SPORTS_LIST.length} môn</button>
          </div>
        ) : (
          <div className="hm-note">
            Chưa có kèo, sân hay giải nào hợp với bạn lúc này. Khảo sát trình độ và giờ rảnh càng đầy đủ, gợi ý càng sát.
            <div className="hm-note-actions">
              <Link className="hm-btn hm-btn--sm hm-btn--primary" to="/community">Xem kèo đang mở</Link>
              <Link className="hm-btn hm-btn--sm hm-btn--ghost" to="/assessment">Cập nhật khảo sát</Link>
            </div>
          </div>
        )
      )}

      {hasSettled && active && active.key !== 'tournaments' && (
        <div className="hm-cards" aria-label={active.label}>
          {active.key === 'lfg' && active.items.map((item) => <LfgCard key={item.card?.id} item={item} />)}
          {active.key === 'courts' && active.items.map((c) => <CourtCard key={c.courtSlotId} c={c} />)}
        </div>
      )}
      {hasSettled && active?.key === 'tournaments' && (
        <div className="hm-cards hm-cards--wide" aria-label={active.label}>
          {active.items.map((t) => <TournamentCard key={t.tournamentId} t={t} showReason={!sharedReason} />)}
        </div>
      )}

      {settled && tabs.length > 0 && failed.length > 0 && (
        <p className="hm-inline-warn" role="status">
          Một số gợi ý chưa tải được.{' '}
          <button type="button" className="hm-link-btn" onClick={retryFailed}>Thử lại</button>
        </p>
      )}
    </section>
  )
}
