import { useEffect, useState } from 'react'
import { confirmDialog } from '../../components/common/confirm.js'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useApi } from '../../hooks/useApi.js'
import { useCurrentUser } from '../../hooks/useCurrentUser.js'
import { PageHeader } from '../../components/layout/AppShell.jsx'
import FacilityReviewAction from '../Rating/FacilityReviewAction.jsx'
import {
  searchTournaments,
  getMyRegistrations,
  getTournament,
  joinTournament,
  cancelTournamentRegistration,
  getMyMatches,
  getCourtSchedule,
  getMyTournamentInvitations,
  respondTournamentInvitation,
  getMyStaffMatches,
} from '../../api/player/tournamentApi.js'
import { getMyTeams } from '../../api/player/teamApi.js'
import TeamsPanel from './TeamsPanel.jsx'
import RefereeMatches from './RefereeMatches.jsx'
import MatchDetail from '../../components/tournament/MatchDetail.jsx'
import MatchScoreModal from '../../components/common/MatchScoreModal.jsx'
import { reportMatchScore } from '../../api/tournamentLiveApi.js'
import { onHubEvent } from '../../api/realtimeHub.js'
import { TournamentWorkspace } from '../../CourtOwner/Tournament/CreateTournament.jsx'
import { FORMAT_LABEL, normalizeFormat } from '../../CourtOwner/Tournament/tournamentRules.js'
import { categoryToSportKey } from '../../api/player/facilityApi.js'
import { sportStyle } from '../Context/sportStyle.js'
import SportFormatInfo from '../../components/common/SportFormatInfo.jsx'

// Trận hòa (chỉ vòng bảng / vòng tròn bóng đá): resultType = DRAW, winnerId / winnerName = null
const isDraw = (match) => String(match?.resultType || '').toUpperCase() === 'DRAW'
const TIER_LABEL = { AMATEUR: 'Phong trào', SEMI_PRO: 'Bán chuyên', PRO: 'Chuyên nghiệp' }
// Giải đủ người / hết nhận đăng ký (BE 25/11: isFull, isRegistrationOpen) thì không cho bấm đăng ký
const registerBlocked = (t) => (t?.isFull ? 'Đã đủ người' : t?.registrationOpen === false ? 'Đã đóng đăng ký' : '')
const PURPOSE_LABEL = { EXCHANGE: 'Giao lưu', COMMERCIAL: 'Thương mại', DEVELOPMENT: 'Phát triển chuyên môn', INTERNAL: 'Nội bộ' }
const money = (value) => (value ? `${new Intl.NumberFormat('vi-VN').format(value)} Điểm` : 'Miễn phí')
const date = (value) => (value ? new Date(value).toLocaleDateString('vi-VN') : '—')
// Ngày của giải chưa được ban tổ chức nhập
const dateOrTba = (value) => (value ? date(value) : 'Chưa công bố')
// Lệ phí theo từng nội dung thi đấu: hiện khoảng thấp nhất – cao nhất
const feeRange = (tournament) => {
  if (tournament.entryFee != null) return money(tournament.entryFee)
  const fees = (tournament.children || []).map((child) => child.entryFee).filter((fee) => fee != null)
  if (fees.length === 0) return 'Theo từng nội dung'
  const min = Math.min(...fees)
  const max = Math.max(...fees)
  return min === max ? money(min) : `${money(min)} – ${money(max)}`
}
const dateTime = (value) => (value ? new Date(value).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '—')
const clockTime = (value) => (value ? new Date(value).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '—')

const STATUS = {
  OPEN: ['Đang mở đăng ký', 'green'],
  REGISTRATION: ['Đang mở đăng ký', 'green'],
  UPCOMING: ['Sắp diễn ra', 'blue'],
  ONGOING: ['Đang diễn ra', 'amber'],
  INPROGRESS: ['Đang diễn ra', 'amber'],
  COMPLETED: ['Đã kết thúc', 'gray'],
  FINISHED: ['Đã kết thúc', 'gray'],
  CANCELLED: ['Đã hủy', 'red'],
  PAID: ['Đã thanh toán', 'green'],
  PENDING: ['Chờ thanh toán', 'amber'],
  REFUNDED: ['Đã hoàn tiền', 'gray'],
}
function StatusBadge({ value }) {
  const [label, tone] = STATUS[String(value || '').toUpperCase().replace(/[_\s]/g, '')] || [value || '—', 'gray']
  return <span className={`snx-badge snx-badge--${tone}`}>{label}</span>
}

// Trạng thái trận khác trạng thái đăng ký giải. Trận đang đá vẫn là SCHEDULED: đọc liveState.
const MATCH_STATUS = {
  PENDING: ['Chờ đấu thủ', 'gray'],
  SCHEDULED: ['Sắp đấu', 'blue'],
  PENDING_CONFIRM: ['Chờ xác nhận tỉ số', 'amber'],
  FINISHED: ['Đã kết thúc', 'gray'],
}
const LIVE_STATE = { CALLED: ['Mời ra sân', 'green'], IN_PLAY: ['Đang đấu', 'amber'] }
function MatchStatusBadge({ status, liveState }) {
  const code = String(status || '').toUpperCase()
  const live = code === 'SCHEDULED' && LIVE_STATE[String(liveState || '').toUpperCase()]
  const [label, tone] = live || MATCH_STATUS[code] || [status || '—', 'gray']
  return <span className={`snx-badge snx-badge--${tone}`}>{label}</span>
}

const TABS = [
  { key: 'open', label: 'Đang mở đăng ký', icon: 'event_available' },
  { key: 'mine', label: 'Giải của tôi', icon: 'how_to_reg' },
  { key: 'matches', label: 'Lịch thi đấu', icon: 'sports_score' },
  { key: 'teams', label: 'Đội của tôi', icon: 'groups' },
  { key: 'invitations', label: 'Lời mời giải', icon: 'mail' },
  { key: 'organize', label: 'Giải tôi tổ chức', icon: 'campaign' },
  // Chỉ người được BTC thêm làm trọng tài / nhân sự điểm danh mới thấy: FE chỉ biết qua my-staff-matches có trận
  // (BE chưa có API "giải tôi làm nhân sự" nên trước khi giải sinh sơ đồ trọng tài chưa thấy tab)
  { key: 'referee', label: 'Trận tôi làm nhân sự', icon: 'sports' },
]

function TournamentCard({ tournament, actions, onOpen, showRegistration }) {
  // Tab "Đang mở đăng ký": giải đủ người / đóng đăng ký thì badge nói đúng như nút bên dưới
  const blocked = showRegistration ? registerBlocked(tournament) : ''
  return (
    <article className="snx-card snx-stack" style={{ gap: 12, height: '100%' }}>
      {tournament.imageUrl && (
        <button type="button" onClick={onOpen} aria-label={`Xem giải ${tournament.name}`} style={{ padding: 0, border: 0, background: 'none', cursor: 'pointer' }}>
          <img src={tournament.imageUrl} alt="" loading="lazy" style={{ display: 'block', width: '100%', height: 140, objectFit: 'cover', borderRadius: 12 }} />
        </button>
      )}
      <div className="snx-row" style={{ alignItems: 'flex-start' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <button type="button" onClick={onOpen} style={{ padding: 0, border: 0, background: 'none', cursor: 'pointer', textAlign: 'left' }}>
            <h3 className="snx-card-title">{tournament.name}</h3>
          </button>
          <p className="snx-card-subtitle" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            {tournament.sport && <span className="snx-sport-tag" style={sportStyle(categoryToSportKey(tournament.sport))}>{tournament.sport}</span>}
            <span>{tournament.facility || (tournament.sport ? '' : '—')}</span>
          </p>
        </div>
        {blocked
          ? <span className="snx-badge snx-badge--gray">{blocked}</span>
          : <StatusBadge value={tournament.registrationStatus || tournament.status} />}
      </div>
      <dl className="snx-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 10, margin: 0, fontSize: 13 }}>
        <div><dt className="snx-muted">Bắt đầu</dt><dd style={{ margin: 0, fontWeight: 600 }}>{dateOrTba(tournament.starts)}</dd></div>
        <div><dt className="snx-muted">Hạn đăng ký</dt><dd style={{ margin: 0, fontWeight: 600 }}>{dateOrTba(tournament.deadline)}</dd></div>
        <div><dt className="snx-muted">Lệ phí</dt><dd style={{ margin: 0, fontWeight: 600 }}>{feeRange(tournament)}</dd></div>
        {showRegistration && tournament.capacity != null && <div><dt className="snx-muted">Đã đăng ký</dt><dd style={{ margin: 0, fontWeight: 600 }}>{tournament.registered ?? 0}/{tournament.capacity} suất</dd></div>}
        {tournament.teamName && <div><dt className="snx-muted">Đội</dt><dd style={{ margin: 0, fontWeight: 600 }}>{tournament.teamName}</dd></div>}
      </dl>
      <div className="snx-row" style={{ marginTop: 'auto' }}>
        <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" onClick={onOpen}><span className="material-symbols-outlined">info</span>Chi tiết</button>
        <span className="snx-spacer" />
        {actions}
      </div>
    </article>
  )
}

function TournamentDetailModal({ id, onClose, onRegister }) {
  const detail = useApi(() => getTournament(id), [id])
  const schedule = useApi(() => getCourtSchedule(id), [id], { initialData: null })
  const [matchId, setMatchId] = useState(null)
  const t = detail.data

  return (
    <div className="snx-modal-backdrop" role="presentation">
      <div className="snx-modal snx-modal--wide" role="dialog" aria-modal="true" aria-labelledby="tournament-detail-title">
        <div className="snx-modal-head">
          <div>
            <h2 id="tournament-detail-title" className="snx-card-title">{t?.name || 'Đang tải…'}</h2>
            <p className="snx-card-subtitle">{t?.sport}</p>
          </div>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" aria-label="Đóng" onClick={onClose}><span className="material-symbols-outlined">close</span></button>
        </div>
        {detail.error && <div className="snx-alert snx-alert--error">{detail.error}</div>}
        {t?.imageUrl && <img src={t.imageUrl} alt={`Ảnh bìa giải ${t.name}`} style={{ display: 'block', width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 12, marginBottom: 12 }} />}
        {t && (
          <div className="snx-stack">
            <div className="snx-row"><StatusBadge value={t.status} /></div>

            {/* Thông tin giải: đủ các ô của form tạo giải (trừ file PDF gửi Admin) */}
            <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 220px), 1fr))', gap: '10px 16px', margin: 0 }}>
              {[
                ['Ban tổ chức', t.organizer || '—'],
                ['Cơ sở thi đấu', [t.facility, t.address].filter(Boolean).join(' · ') || '—'],
                ['Thời gian thi đấu', t.starts || t.ends ? `${dateOrTba(t.starts)} – ${dateOrTba(t.ends)}` : 'Chưa công bố'],
                ['Hạn đăng ký', t.deadlineAt ? dateTime(t.deadlineAt) : 'Chưa công bố'],
                ['Cấp giải', TIER_LABEL[t.tier] || '—'],
                ['Mục đích', PURPOSE_LABEL[t.purpose] || '—'],
                ['Hình thức đăng ký', [t.categoryTypeName || t.registrationGuide, t.minTeamSize || t.maxTeamSize ? `đội ${t.minTeamSize ?? '?'}–${t.maxTeamSize ?? '?'} người` : ''].filter(Boolean).join(', ') || '—'],
                ['Số người tham gia', `${t.registered ?? 0}${t.capacity ? `/${t.capacity}` : ''} đã đăng ký`],
                ['Thể thức thi đấu', FORMAT_LABEL[normalizeFormat(t.format)] || t.format || '—'],
                ['Lệ phí', money(t.entryFee)],
                ...(t.minRating != null || t.maxRating != null || t.minRatedMatches != null
                  ? [['Điều kiện Elo', [t.minRating != null && `từ ${t.minRating}`, t.maxRating != null && `đến ${t.maxRating}`, t.minRatedMatches != null && `ít nhất ${t.minRatedMatches} trận giải`].filter(Boolean).join(', ')]]
                  : []),
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="snx-muted" style={{ fontSize: 13 }}>{label}</dt>
                  <dd style={{ margin: '2px 0 0', fontSize: 14, fontWeight: 600 }}>{value}</dd>
                </div>
              ))}
            </dl>

            <SportFormatInfo sportFormat={t.sportFormat} />

            <section>
              <h3 className="snx-card-title" style={{ fontSize: 15, marginBottom: 6 }}>Giải thưởng <span className="snx-muted" style={{ fontSize: 13, fontWeight: 500 }}>(Ban tổ chức tự trao ngoài hệ thống)</span></h3>
              {t.prizes?.length
                ? <div className="snx-row" style={{ gap: 6 }}>{t.prizes.map((p) => <span key={p.position} className="snx-badge snx-badge--amber">{p.position}: {money(p.amount)}</span>)}</div>
                : <p className="snx-muted" style={{ margin: 0 }}>Không có giải thưởng.</p>}
            </section>

            <section>
              <h3 className="snx-card-title" style={{ fontSize: 15, marginBottom: 6 }}>Giới thiệu giải</h3>
              <p style={{ margin: 0, fontSize: 14, whiteSpace: 'pre-wrap' }}>{t.description || <span className="snx-muted">Ban tổ chức chưa viết giới thiệu.</span>}</p>
            </section>

            {schedule.data?.matches?.length > 0 && (
              <section>
                <h3 className="snx-card-title" style={{ fontSize: 15, marginBottom: 6 }}>Lịch các trận</h3>
                <div className="snx-list">
                  {schedule.data.matches.map((m) => (
                    <button key={m.matchId} type="button" className="snx-list-item" style={{ border: 0, borderBottom: '1px solid #eef2f1', background: 'transparent', cursor: 'pointer', textAlign: 'left' }} onClick={() => setMatchId(m.matchId)}>
                      <span className="material-symbols-outlined" style={{ color: '#15803d' }}>sports_score</span>
                      <div style={{ flex: 1 }}><strong style={{ fontSize: 14 }}>{m.roundName || 'Trận đấu'}</strong><div className="snx-muted">{m.courtName || 'Chưa xếp sân'} · {dateTime(m.startTime)}</div></div>
                      <MatchStatusBadge status={m.status} liveState={m.liveState} />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {matchId && <MatchDetail key={matchId} matchId={matchId} onClose={() => setMatchId(null)} onChanged={schedule.refresh} />}
          </div>
        )}
        <div className="snx-modal-foot">
          <button type="button" className="snx-btn snx-btn--secondary" onClick={onClose}>Đóng</button>
          {/* Giải đang diễn ra: trang tỉ số trực tiếp công khai */}
          {t && String(t.status || '').toUpperCase().replace(/[_\s]/g, '') === 'INPROGRESS' && (
            <Link className="snx-btn snx-btn--secondary" to={`/live/${encodeURIComponent(id)}`}><span className="material-symbols-outlined">live_tv</span>Xem trực tiếp</Link>
          )}
          {/* Đã sinh sơ đồ: biên bản bốc thăm công khai, tự kiểm tra được */}
          {t && ['INPROGRESS', 'FINISHED', 'COMPLETED'].includes(String(t.status || '').toUpperCase().replace(/[_\s]/g, '')) && (
            <Link className="snx-btn snx-btn--ghost" to={`/draw/${encodeURIComponent(id)}`}><span className="material-symbols-outlined">casino</span>Biên bản bốc thăm</Link>
          )}
          {onRegister && t && (registerBlocked(t)
            ? <button type="button" className="snx-btn snx-btn--secondary" disabled>{registerBlocked(t)}</button>
            : <button type="button" className="snx-btn snx-btn--primary" onClick={() => onRegister(t)}>Đăng ký tham gia</button>)}
        </div>
      </div>
    </div>
  )
}

// Hình thức đăng ký do BTC chọn khi tạo giải (categoryType); người chơi không tự đổi
const TEAM_CATEGORY = new Set(['PREMADE_TEAMS', '1'])
function RegisterModal({ target, teams, onClose, onDone }) {
  const me = useCurrentUser()
  const [teamId, setTeamId] = useState('')
  const [busy, setBusy] = useState(false)
  const isTeam = TEAM_CATEGORY.has(String(target.categoryType).toUpperCase())
  // Đội đúng môn của giải; chỉ đội trưởng đăng ký cho đội, số thành viên phải trong khoảng BTC đặt
  const teamOptions = (target.sportId ? teams.filter((team) => !team.sportCategoryId || team.sportCategoryId === target.sportId) : teams).map((team) => {
    const reason = me.id && team.captainId && String(team.captainId) !== String(me.id) ? 'bạn không phải đội trưởng'
      : target.minTeamSize != null && team.totalMembers < target.minTeamSize ? `cần ít nhất ${target.minTeamSize} người`
        : target.maxTeamSize != null && team.totalMembers > target.maxTeamSize ? `tối đa ${target.maxTeamSize} người`
          : ''
    return { ...team, reason }
  })

  const confirm = async () => {
    if (isTeam && !teamId) { toast.error('Giải đăng ký theo đội: chọn đội của bạn.'); return }
    setBusy(true)
    try {
      // POST /api/v1/tournaments/{id}/join?teamId= : trừ lệ phí và giữ trong ví. teamId chỉ gửi với giải đội.
      // Cần khảo sát người chơi + Elo môn này (cả đội) + đủ điều kiện Elo của cấp giải.
      await joinTournament(target.id, isTeam ? teamId : undefined, target.sportId)
      toast.success('Đăng ký giải thành công. Lệ phí được giữ trong ví đến khi giải diễn ra.')
      window.dispatchEvent(new Event('escrow_balance_updated'))
      onDone()
    } catch (error) {
      toast.error(error?.message || 'Không đăng ký được giải.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="snx-modal-backdrop" role="presentation">
      <div className="snx-modal" role="dialog" aria-modal="true" aria-labelledby="register-title">
        <div className="snx-modal-head">
          <div><h2 id="register-title" className="snx-card-title">Đăng ký: {target.name}</h2><p className="snx-card-subtitle">Lệ phí được trừ từ ví và giữ ký quỹ đến khi giải diễn ra.</p></div>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" aria-label="Đóng" onClick={onClose}><span className="material-symbols-outlined">close</span></button>
        </div>
        <div className="snx-stack">
          <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', margin: 0 }}>
            <div><dt className="snx-muted" style={{ fontSize: 13 }}>Hình thức đăng ký (BTC quy định)</dt><dd style={{ margin: '2px 0 0', fontWeight: 600 }}>{target.categoryTypeName || (isTeam ? 'Theo đội' : 'Cá nhân')}</dd></div>
            <div><dt className="snx-muted" style={{ fontSize: 13 }}>Lệ phí</dt><dd style={{ margin: '2px 0 0', fontWeight: 600 }}>{money(target.entryFee)}</dd></div>
          </dl>
          {isTeam ? (
            <>
              <label className="snx-field">Đội đăng ký
                <select className="snx-select" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
                  <option value="">— Chọn đội —</option>
                  {teamOptions.map((team) => <option key={team.id} value={team.id} disabled={!!team.reason}>{team.name} ({team.totalMembers} người){team.reason ? ` — ${team.reason}` : ''}</option>)}
                </select>
              </label>
              {target.minTeamSize != null && <p className="snx-muted" style={{ margin: 0 }}>Mỗi đội {target.minTeamSize === target.maxTeamSize ? `đúng ${target.minTeamSize}` : `${target.minTeamSize}–${target.maxTeamSize ?? '?'}`} người. Đội trưởng đăng ký cho cả đội.</p>}
              {teamOptions.length === 0 && <p className="snx-muted" style={{ margin: 0 }}>Bạn chưa có đội môn này. Tạo đội ở tab “Đội của tôi”.</p>}
            </>
          ) : (
            <p className="snx-muted" style={{ margin: 0 }}>{String(target.categoryType).toUpperCase() === 'RANDOM_DOUBLES' ? 'Bạn đăng ký cá nhân, Ban tổ chức bốc thăm ghép đôi.' : 'Bạn đăng ký cá nhân.'}</p>
          )}
          <p className="snx-muted" style={{ margin: 0 }}>Bạn{isTeam ? ' và cả đội' : ''} cần có Elo môn này.</p>
        </div>
        <div className="snx-modal-foot">
          <button type="button" className="snx-btn snx-btn--secondary" onClick={onClose}>Hủy</button>
          <button type="button" className="snx-btn snx-btn--primary" disabled={busy || (isTeam && !teamId)} onClick={confirm}>{busy ? 'Đang đăng ký…' : 'Xác nhận đăng ký'}</button>
        </div>
      </div>
    </div>
  )
}

// Lời mời vào giải nội bộ: chấp nhận = đăng ký thật (giữ lệ phí trong ví, kiểm tra khảo sát / Elo); lỗi thì lời mời vẫn chờ
const INVITATION_STATUS = { PENDING: ['Chờ phản hồi', 'amber'], ACCEPTED: ['Đã nhận', 'green'], DECLINED: ['Đã từ chối', 'gray'], CANCELLED: ['BTC đã thu hồi', 'gray'] }
function InvitationsPanel({ onChanged }) {
  const invitations = useApi(() => getMyTournamentInvitations(), [], { initialData: [] })
  const [busyId, setBusyId] = useState(null)
  const respond = async (invitation, accept) => {
    if (accept && invitation.entryFee > 0 && !(await confirmDialog(`Nhận lời mời và đóng lệ phí ${money(invitation.entryFee)} (giữ trong ví tới khi giải kết thúc)?`))) return
    setBusyId(invitation.id)
    try {
      await respondTournamentInvitation(invitation.id, accept)
      toast.success(accept ? 'Đã nhận lời mời và đăng ký bảng đấu.' : 'Đã từ chối lời mời.')
      invitations.refresh()
      if (accept) onChanged?.()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusyId(null)
    }
  }
  if (invitations.loading) return <p className="snx-muted">Đang tải…</p>
  if (invitations.error) return <div className="snx-alert snx-alert--error">{invitations.error}</div>
  if (!invitations.data.length) return <div className="snx-empty"><span className="material-symbols-outlined">mail</span>Bạn chưa có lời mời giải đấu nào.</div>
  return (
    <div className="snx-card">
      <div className="snx-list">
        {invitations.data.map((inv) => {
          const [label, tone] = INVITATION_STATUS[inv.status] || [inv.status, 'gray']
          return (
            <div key={inv.id} className="snx-list-item" style={{ alignItems: 'flex-start' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ fontSize: 14 }}>{inv.tournamentName}</strong>
                <div className="snx-muted">
                  {[`Mời bởi ${inv.invitedByName}`, inv.teamName && `Đội ${inv.teamName}`, `Lệ phí ${money(inv.entryFee)}`, inv.startDate && `Thi đấu ${date(inv.startDate)}`, inv.registrationDeadline && `Hạn ${dateTime(inv.registrationDeadline)}`].filter(Boolean).join(' · ')}
                </div>
                {inv.message && <div style={{ fontSize: 13, marginTop: 4 }}>“{inv.message}”</div>}
              </div>
              <span className={`snx-badge snx-badge--${tone}`}>{label}</span>
              {inv.status === 'PENDING' && (
                <div className="snx-row" style={{ gap: 6 }}>
                  <button type="button" className="snx-btn snx-btn--primary snx-btn--sm" disabled={busyId === inv.id} onClick={() => respond(inv, true)}>Nhận lời mời</button>
                  <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={busyId === inv.id} onClick={() => respond(inv, false)}>Từ chối</button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// openMatchId (?matchId=, vd từ thông báo "Xác nhận tỉ số trận đấu"): mở sẵn chi tiết trận đó
function MyMatches({ onBrowse, openMatchId, onOpenMatch }) {
  const matches = useApi(() => getMyMatches(), [], { initialData: [] })
  const { refresh } = matches
  const [reportId, setReportId] = useState(null)
  // Thông báo về 1 trận (đối thủ báo / phản đối tỉ số, gọi ra sân...): tải lại để cập nhật nút và nhãn
  useEffect(() => onHubEvent('notificationReceived', (n) => { if (n?.matchId) refresh() }, { onReconnected: refresh }), [refresh])

  const detail = openMatchId && (
    <div className="snx-modal-backdrop" role="presentation">
      <div className="snx-modal" role="dialog" aria-modal="true" aria-label="Chi tiết trận đấu" style={{ padding: 0, background: 'transparent', boxShadow: 'none' }}>
        <MatchDetail key={openMatchId} matchId={openMatchId} onClose={() => onOpenMatch(null)} onChanged={refresh} />
      </div>
    </div>
  )
  if (matches.loading && !matches.data.length) return <p className="snx-muted">Đang tải…</p>
  if (matches.error) return <div className="snx-alert snx-alert--error">{matches.error}</div>
  if (!matches.data.length) return <>{detail}<div className="snx-empty"><span className="material-symbols-outlined">sports_score</span>Bạn chưa có trận đấu nào được xếp lịch.<div className="snx-row" style={{ justifyContent: 'center', marginTop: 12 }}><button type="button" className="snx-btn snx-btn--primary" onClick={onBrowse}>Tìm giải đang mở</button></div></div></>
  return (
    <div className="snx-card">
      <div className="snx-list">
        {matches.data.map((m) => (
          <div key={m.matchId} className="snx-list-item" role="button" tabIndex={0} style={{ alignItems: 'flex-start', cursor: 'pointer' }}
            onClick={() => onOpenMatch(m.matchId)}
            onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onOpenMatch(m.matchId) } }}>
            <div style={{ minWidth: 92 }}><strong style={{ fontSize: 14 }}>{dateTime(m.startTime)}</strong><div className="snx-muted">{m.courtName ? [m.facilityName, m.courtName].filter(Boolean).join(' – ') : 'Chưa xếp sân'}</div></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ fontSize: 14 }}>{m.mySideName || 'Bạn'} <span className="snx-muted">vs</span> {m.opponentName || 'Chờ xác định'}</strong>
              <div className="snx-muted">{[m.tournamentName, m.roundName, !m.courtName && m.facilityName].filter(Boolean).join(' · ')}</div>
              {/* Trận liền trước trong ngày ở cơ sở khác: quãng đường ước tính từ tọa độ, departBy = giờ nên xuất phát */}
              {m.travel && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, fontSize: 13, color: '#b45309' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>directions_car</span>
                  Cách trận trước{m.travel.fromFacilityName ? ` (${m.travel.fromFacilityName})` : ''} {Number(m.travel.distanceKm).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} km, xuất phát trước {clockTime(m.travel.departBy)}
                </div>
              )}
              {isDraw(m)
                ? <div style={{ fontSize: 13, marginTop: 2 }}><strong>Hòa</strong></div>
                : m.winnerName && <div style={{ fontSize: 13, marginTop: 2 }}>Thắng: <strong>{m.winnerName}</strong></div>}
              {String(m.liveState || '').toUpperCase() === 'CALLED' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 14, fontWeight: 700, color: '#15803d' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>campaign</span>
                  Mời ra sân: {[m.facilityName, m.courtName].filter(Boolean).join(' · ') || 'xem sân với Ban tổ chức'}
                </div>
              )}
              {(m.canRespondScore || m.canReportScore) && (
                <div className="snx-row" style={{ gap: 6, marginTop: 6 }}>
                  {m.canRespondScore && <span className="snx-badge snx-badge--amber">Cần bạn xác nhận tỉ số</span>}
                  {m.canReportScore && !m.canRespondScore && (
                    <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={(event) => { event.stopPropagation(); setReportId(m.matchId) }}>Báo tỉ số</button>
                  )}
                </div>
              )}
            </div>
            <MatchStatusBadge status={m.status} liveState={m.liveState} />
          </div>
        ))}
      </div>
      {detail}
      {reportId && (
        <MatchScoreModal
          matchId={reportId}
          title="Báo tỉ số trận đấu"
          submitLabel="Gửi tỉ số"
          selfReport
          onClose={() => setReportId(null)}
          onSubmit={async (payload) => {
            await reportMatchScore(reportId, payload)
            toast.success('Đã gửi tỉ số. Chờ đối thủ xác nhận.')
            setReportId(null)
            refresh()
          }}
        />
      )}
    </div>
  )
}

function TournamentList() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const requestedTab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'open'
  const setTab = (key) => setParams(key === 'open' ? {} : { tab: key })
  const [keyword, setKeyword] = useState('')
  const [search, setSearch] = useState('')
  // ?tournamentId= (từ gợi ý trang chủ / trợ lý AI / thông báo) mở sẵn chi tiết giải.
  // Đang ở trang này mà bấm thông báo giải khác thì URL đổi → mở giải mới.
  // Tab "Tổ chức giải" dùng ?tournamentId= để chọn giải trong màn quản lý, không mở chi tiết công khai.
  const urlTournamentId = requestedTab === 'organize' ? null : params.get('tournamentId')
  const [detailId, setDetailId] = useState(urlTournamentId)
  const [seenUrlId, setSeenUrlId] = useState(urlTournamentId)
  if (urlTournamentId !== seenUrlId) {
    setSeenUrlId(urlTournamentId)
    if (urlTournamentId) setDetailId(urlTournamentId)
  }
  const [registerTarget, setRegisterTarget] = useState(null)
  const [busyId, setBusyId] = useState(null)

  // GET /api/v1/tournaments/search?registrationOpen=true
  const openList = useApi(() => searchTournaments({ keyword: search || undefined, registrationOpen: true, pageSize: 50 }), [search], { initialData: { items: [] } })
  // GET /api/v1/tournaments/my-registrations
  const mine = useApi(getMyRegistrations, [], { initialData: [] })
  const teams = useApi(getMyTeams, [], { initialData: [] })
  const me = useCurrentUser()
  const registeredIds = new Set((mine.data || []).map((t) => t.parentId))

  const openRegister = async (tournament) => {
    try {
      // Danh sách giải không có lệ phí / hình thức đăng ký: lấy chi tiết giải
      setRegisterTarget(await getTournament(tournament.id))
      setDetailId(null)
    } catch (error) {
      toast.error(error?.message || 'Không tải được thông tin giải.')
    }
  }

  // Đăng ký theo đội: chỉ đội trưởng được hủy (BE vẫn tự chặn). Không tìm thấy đội trong danh sách thì để BE quyết.
  const canCancel = (registration) => {
    if (!registration.teamId || !me?.id) return true
    const team = (teams.data || []).find((item) => String(item.id) === registration.teamId)
    return !team || team.captainId === String(me.id)
  }

  const cancelRegister = async (tournament) => {
    // Hoàn lệ phí: trước hạn đăng ký 100%, sau hạn không hoàn.
    const refundNote = !tournament.deadline
      ? 'Lệ phí sẽ được hoàn theo quy định của giải.'
      : new Date() <= new Date(tournament.deadline)
        ? 'Bạn được hoàn 100% lệ phí vì còn trong hạn đăng ký.'
        : 'Đã quá hạn đăng ký nên lệ phí sẽ không được hoàn.'
    if (!(await confirmDialog(`Hủy đăng ký giải "${tournament.name}"? ${refundNote}`))) return
    setBusyId(tournament.id)
    try {
      await cancelTournamentRegistration(tournament.id)
      toast.success('Đã hủy đăng ký.')
      mine.refresh()
      openList.refresh()
      window.dispatchEvent(new Event('escrow_balance_updated'))
    } catch (error) {
      toast.error(error?.message || 'Không hủy được đăng ký.')
    } finally {
      setBusyId(null)
    }
  }

  // GET /tournaments/my-staff-matches: có trận = đang là trọng tài / người nhập điểm của giải
  const staffMatches = useApi(getMyStaffMatches, [], { initialData: [] })
  const isReferee = (staffMatches.data?.length || 0) > 0
  // Mở thẳng ?tab=referee mà không phải trọng tài thì về tab mặc định (chờ tải xong mới quyết)
  const tab = requestedTab === 'referee' && !isReferee && !staffMatches.loading ? 'open' : requestedTab
  const list = tab === 'open' ? openList.data?.items || [] : mine.data || []
  const current = tab === 'open' ? openList : mine
  const counts = { mine: mine.data?.length || 0, referee: staffMatches.data?.length || 0 }

  return (
    <div className="snx-page">
      <PageHeader
        eyebrow="Giải đấu"
        eyebrowIcon="emoji_events"
        title="Giải đấu & Đội"
        subtitle="Tìm giải đang mở đăng ký, theo dõi lịch thi đấu và quản lý đội của bạn."
      />

      <div className="snx-row" style={{ marginBottom: 16 }}>
        <div className="snx-tabs" role="tablist" aria-label="Mục giải đấu">
          {TABS.filter((t) => t.key !== 'referee' || isReferee).map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={`snx-tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              <span className="material-symbols-outlined">{t.icon}</span>{t.label}
              {counts[t.key] > 0 && <span className="snx-tab-count">{counts[t.key]}</span>}
            </button>
          ))}
        </div>
        <span className="snx-spacer" />
        <Link className="snx-btn snx-btn--ghost" to="/festivals"><span className="material-symbols-outlined">festival</span>Ngày hội đa môn</Link>
        {tab === 'open' && (
          <form className="snx-row" style={{ flex: '0 1 420px' }} onSubmit={(e) => { e.preventDefault(); setSearch(keyword.trim()) }}>
            <label className="snx-search"><span className="material-symbols-outlined">search</span><input className="snx-input" placeholder="Tìm theo tên giải…" value={keyword} onChange={(e) => setKeyword(e.target.value)} /></label>
            <button type="submit" className="snx-btn snx-btn--secondary">Tìm</button>
          </form>
        )}
      </div>

      {tab === 'teams' && <TeamsPanel />}
      {tab === 'invitations' && <InvitationsPanel onChanged={() => mine.refresh?.()} />}
      {tab === 'organize' && <TournamentWorkspace mode="player" embedded />}
      {tab === 'matches' && <MyMatches onBrowse={() => setTab('open')} openMatchId={params.get('matchId')} onOpenMatch={(id) => setParams(id ? { tab: 'matches', matchId: id } : { tab: 'matches' })} />}
      {tab === 'referee' && <RefereeMatches matches={staffMatches} />}

      {(tab === 'open' || tab === 'mine') && (
        <>
          {current.loading && <p className="snx-muted">Đang tải…</p>}
          {current.error && <div className="snx-alert snx-alert--error">{current.error}</div>}
          {!current.loading && !current.error && list.length === 0 && (
            <div className="snx-empty"><span className="material-symbols-outlined">emoji_events</span>{tab === 'open' ? 'Hiện chưa có giải nào mở đăng ký.' : 'Bạn chưa đăng ký giải nào.'}{tab !== 'open' && <div className="snx-row" style={{ justifyContent: 'center', marginTop: 12 }}><button type="button" className="snx-btn snx-btn--primary" onClick={() => setTab('open')}>Xem giải đang mở</button></div>}</div>
          )}
          <div className="snx-grid snx-grid--2">
            {list.map((tournament) => (
              <TournamentCard
                key={tournament.id}
                tournament={tournament}
                showRegistration={tab === 'open'}
                onOpen={() => setDetailId(tab === 'mine' ? tournament.parentId : tournament.id)}
                actions={
                  tab === 'open' ? (
                    registeredIds.has(tournament.id)
                      ? <span className="snx-badge snx-badge--green">Đã đăng ký</span>
                      // Đủ người / đóng đăng ký: badge trên thẻ đã báo, không lặp nút bị khóa
                      : registerBlocked(tournament)
                        ? null
                        : <button type="button" className="snx-btn snx-btn--primary snx-btn--sm" onClick={() => openRegister(tournament)}>Đăng ký tham gia</button>
                  ) : (
                    <>
                      {tournament.isCheckedIn && <span className="snx-badge snx-badge--green">Đã điểm danh</span>}
                      {canCancel(tournament)
                        ? <button type="button" className="snx-btn snx-btn--danger snx-btn--sm" disabled={busyId === tournament.id} onClick={() => cancelRegister(tournament)}>Hủy đăng ký</button>
                        : <span className="snx-muted" style={{ fontSize: 13 }}>Chỉ đội trưởng được hủy đăng ký</span>}
                      <button type="button" className="snx-btn snx-btn--primary snx-btn--sm" onClick={() => navigate(`/qr-pass?type=tournament&tournamentId=${encodeURIComponent(tournament.id)}`)}>
                        <span className="material-symbols-outlined">qr_code_2</span>Vé check-in
                      </button>
                      {/* Đánh giá sân theo giải đã thi đấu (đã điểm danh): gửi tournamentId */}
                      {tournament.isCheckedIn && <FacilityReviewAction target={{ tournamentId: tournament.id }} subject={tournament.facility} />}
                      {/* Giải đã xong: thẻ thành tích của tôi (trang công khai, lưu được ảnh) */}
                      {me?.id && ['FINISHED', 'COMPLETED'].includes(String(tournament.status || '').toUpperCase()) && (
                        <Link className="snx-btn snx-btn--secondary snx-btn--sm" to={`/tournaments/${encodeURIComponent(tournament.parentId || tournament.id)}/athletes/${encodeURIComponent(me.id)}`}>
                          <span className="material-symbols-outlined">military_tech</span>Thẻ thành tích
                        </Link>
                      )}
                    </>
                  )
                }
              />
            ))}
          </div>
        </>
      )}

      {detailId && (
        <TournamentDetailModal
          id={detailId}
          onClose={() => setDetailId(null)}
          onRegister={tab === 'open' && !registeredIds.has(detailId) ? openRegister : null}
        />
      )}
      {registerTarget && (
        <RegisterModal
          target={registerTarget}
          teams={teams.data || []}
          onClose={() => setRegisterTarget(null)}
          onDone={() => { setRegisterTarget(null); mine.refresh(); openList.refresh() }}
        />
      )}
    </div>
  )
}

export default TournamentList
