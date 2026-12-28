import { useState } from 'react'
import { toast } from 'sonner'
import { checkInTournament, getMatch, previewTournamentCheckIn, updateMatchScore } from '../../api/player/tournamentApi.js'
import MatchScoreModal from '../../components/common/MatchScoreModal.jsx'
import TournamentQrCheckIn from '../../components/common/TournamentQrCheckIn.jsx'
import LiveScorer from '../../components/tournament/LiveScorer.jsx'

const dateTime = (value) => (value ? new Date(value).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : 'Chưa xếp giờ')
// SCORER đã gộp vào REFEREE (BE). CHECKIN: nhân sự điểm danh (BE 01/12)
const ROLE_LABEL = { REFEREE: 'Trọng tài', SCORER: 'Trọng tài', CHECKIN: 'Nhân sự điểm danh', OTHER: 'Nhân sự' }
const roleOf = (m) => String(m.staffRole || '').toUpperCase()
const isCheckInStaff = (m) => roleOf(m) === 'CHECKIN'
const isReferee = (m) => ['REFEREE', 'SCORER'].includes(roleOf(m))
// Tỉ số trọng tài đã nhập: khóa, không nhập / sửa lại được
const locked = (m) => m.scoredByReferee === true && String(m.status).toUpperCase() === 'FINISHED'
// Nút ghi điểm trực tiếp theo liveState của my-staff-matches
const LIVE_ACTION = { READY: 'Bắt đầu ghi điểm', CALLED: 'Bắt đầu ghi điểm', IN_PLAY: 'Ghi điểm tiếp' }

// Điểm danh của nhân sự điểm danh (BE 01/12: chỉ BTC, Admin, nhân sự CHECKIN; trọng tài không còn điểm danh).
// Quét mã QR của trận (TM-…) → kiểm tra trước (preview) để đối chiếu ảnh → Điểm danh.
// Hoặc điểm danh tay từng bên theo danh sách trận (gửi participantId + matchId).
function MatchCheckIn({ matches, onChanged }) {
  const [busyKey, setBusyKey] = useState('')
  // Giải 1 tầng: id giải trên trận là id dùng cho API điểm danh
  const tournamentId = matches[0]?.tournamentId
  const finished = (m) => String(m.status).toUpperCase() === 'FINISHED'
  const known = (name) => name && name !== 'TBD'
  const pending = matches
    .filter((m) => !finished(m) && known(m.participant1Name) && known(m.participant2Name))
    .sort((x, y) => String(x.startTime || '9').localeCompare(String(y.startTime || '9')))

  const checkInByCode = async (qrCode) => {
    try {
      const res = await checkInTournament(tournamentId, { qrCode })
      toast.success(`Đã điểm danh${res?.fullName ? ` ${res.teamName || res.fullName}` : ''}${res?.roundName ? ` (${res.roundName})` : ''}.`)
      onChanged()
      return true
    } catch (error) {
      toast.error(error?.message || 'Không điểm danh được.')
      return false
    }
  }

  // my-staff-matches không kèm participantId → lấy từ chi tiết trận
  const checkInSide = async (m, n) => {
    const key = `${m.matchId}|${n}`
    setBusyKey(key)
    try {
      const raw = await getMatch(m.matchId)
      const participantId = raw?.[`participant${n}Id`]
      if (!participantId) throw new Error('Không tìm thấy người tham gia của trận.')
      await checkInTournament(m.tournamentId, { participantId, matchId: m.matchId })
      toast.success(`Đã điểm danh ${m[`participant${n}Name`]} cho trận này.`)
      onChanged()
    } catch (error) {
      toast.error(error?.message || 'Không điểm danh được.')
    } finally {
      setBusyKey('')
    }
  }

  return (
    <div className="snx-stack" style={{ gap: 10 }}>
      {tournamentId && <TournamentQrCheckIn onPreview={(qrCode) => previewTournamentCheckIn(tournamentId, { qrCode })} onSubmit={checkInByCode} />}
      <p className="snx-muted" style={{ margin: 0 }}>Điểm danh mở trước giờ trận (bấm sớm hệ thống sẽ báo giờ mở). Đội được tính có mặt khi ít nhất 1 thành viên đã điểm danh.</p>
      {!pending.length ? <p className="snx-muted">Chưa có trận nào chờ điểm danh.</p> : (
        <div className="snx-list">
          {pending.map((m) => (
            <div key={m.matchId} className="snx-list-item" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <div style={{ minWidth: 92 }}><strong style={{ fontSize: 14 }}>{dateTime(m.startTime)}</strong><div className="snx-muted">{m.courtName || 'Chưa xếp sân'}</div></div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div className="snx-muted">{m.roundName}</div>
                {[1, 2].map((n) => {
                  const checked = m[`participant${n}CheckedIn`] === true
                  const key = `${m.matchId}|${n}`
                  return (
                    <div key={n} className="snx-row" style={{ gap: 8, marginTop: 4 }}>
                      <strong style={{ fontSize: 14, flex: 1 }}>{m[`participant${n}Name`]}</strong>
                      {checked
                        ? <span className="snx-badge snx-badge--green">Đã điểm danh</span>
                        : <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={!!busyKey} onClick={() => checkInSide(m, n)}>{busyKey === key ? 'Đang điểm danh…' : 'Điểm danh'}</button>}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Trận của các giải tôi là nhân sự (GET /tournaments/my-staff-matches): trận chưa đá + trận đã xong trong 72 giờ.
// Trọng tài nhập tỉ số trận được phân công; nhân sự điểm danh quét mã QR từng trận.
// Hết giải thì danh sách rỗng, tài khoản trở lại như người chơi thường.
export default function RefereeMatches({ matches }) {
  const [scoring, setScoring] = useState(null)
  const [liveId, setLiveId] = useState(null) // trận đang mở màn ghi điểm trực tiếp
  const [openId, setOpenId] = useState(null) // giải đang mở
  // Trận miễn đấu tự có kết quả, không có gì để nhập
  const list = (matches.data || []).filter((m) => !/miễn đấu/i.test(m.roundName || ''))

  if (matches.loading && !list.length) return <p className="snx-muted">Đang tải…</p>
  if (matches.error) return <div className="snx-alert snx-alert--error">{matches.error}</div>
  if (!list.length) {
    return (
      <div className="snx-card">
        <div className="snx-empty" style={{ paddingBottom: 8 }}>
          <span className="material-symbols-outlined">sports</span>
          <strong>Chưa có trận nào cần bạn xử lý</strong>
        </div>
        <ol className="snx-muted" style={{ margin: '0 auto', maxWidth: 520, paddingLeft: 20, lineHeight: 1.7 }}>
          <li>Ban tổ chức thêm bạn làm trọng tài hoặc nhân sự điểm danh của giải (bằng tài khoản của bạn).</li>
          <li>Khi giải chốt danh sách và sinh sơ đồ, các trận của giải hiện ở đây.</li>
          <li>Nhân sự điểm danh quét mã QR từng trận; trọng tài nhập tỉ số trận được phân công, sửa được trong 72 giờ.</li>
        </ol>
        <p className="snx-muted" style={{ textAlign: 'center', fontSize: 13 }}>Quyền nhân sự hết khi giải kết thúc.</p>
      </div>
    )
  }

  // Gom theo giải; mỗi giải một thẻ, bấm vào mới hiện lịch (rootTournament… chỉ còn ở BE cũ)
  const finished = (m) => String(m.status).toUpperCase() === 'FINISHED'
  const ready = (m) => !finished(m) && m.participant1Name && m.participant2Name && m.participant1Name !== 'TBD' && m.participant2Name !== 'TBD'
  const groups = []
  for (const m of list) {
    const id = String(m.rootTournamentId || m.tournamentId)
    let group = groups.find((g) => g.id === id)
    if (!group) groups.push(group = { id, name: m.rootTournamentName || m.tournamentName, facilityName: m.facilityName, matches: [] })
    group.matches.push(m)
  }
  for (const group of groups) {
    group.checkIn = group.matches.some(isCheckInStaff)
    group.referee = group.matches.some(isReferee)
    // BTC đã phân trọng tài cho giải thì chỉ hiện trận được phân cho mình; giải chưa phân trận nào thì hiện tất cả
    group.assignedOnly = group.matches.some((m) => m.isAssignedOfficial)
    group.scoreMatches = group.matches.filter((m) => isReferee(m) && (!group.assignedOnly || m.isAssignedOfficial))
  }
  const open = groups.find((g) => g.id === openId)

  if (!open) {
    return (
      <div className="snx-card">
        <p className="snx-muted" style={{ marginTop: 0 }}>Bạn là nhân sự của {groups.length} giải. Chọn giải để xem lịch.</p>
        <div className="snx-grid snx-grid--2">
          {groups.map((g) => {
            const waiting = g.matches.filter(ready).length
            const done = g.matches.filter(finished).length
            return (
              <button key={g.id} type="button" onClick={() => setOpenId(g.id)} className="snx-list-item" style={{ textAlign: 'left', cursor: 'pointer', border: '1px solid #E2E8F0', borderRadius: 12, background: '#FFFFFF', alignItems: 'center' }}>
                <span className="material-symbols-outlined" style={{ color: '#15803D' }}>emoji_events</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ fontSize: 14.5, display: 'block' }}>{g.name}</strong>
                  <span className="snx-muted" style={{ fontSize: 13 }}>{g.facilityName}</span>
                  <span style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                    {g.checkIn && <span className="snx-badge snx-badge--blue">Nhân sự điểm danh</span>}
                    {g.referee && waiting > 0 && <span className="snx-badge snx-badge--amber">{waiting} trận chờ đá</span>}
                    <span className="snx-badge snx-badge--gray">{done}/{g.matches.length} trận đã có kết quả</span>
                  </span>
                </span>
                <span className="material-symbols-outlined snx-muted">chevron_right</span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  // Trận chờ nhập tỉ số lên trước, rồi trận chưa đủ hai bên, rồi trận đã xong; cùng nhóm thì trận được phân công trước, rồi theo giờ
  const rank = (m) => (ready(m) ? 0 : finished(m) ? 2 : 1)
  const sorted = [...open.scoreMatches].sort((x, y) => rank(x) - rank(y) || Number(!!y.isAssignedOfficial) - Number(!!x.isAssignedOfficial) || String(x.startTime || '').localeCompare(String(y.startTime || '')))

  return (
    <div className="snx-card">
      <div className="snx-row" style={{ marginBottom: 8 }}>
        <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => setOpenId(null)}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_back</span>Tất cả giải
        </button>
        <div>
          <h3 className="snx-card-title" style={{ margin: 0 }}>{open.name}</h3>
          <div className="snx-muted" style={{ fontSize: 13 }}>{open.facilityName}</div>
        </div>
      </div>
      {open.checkIn && <MatchCheckIn key={open.id} matches={open.matches} onChanged={() => matches.refresh?.()} />}
      {open.referee && (<>
      <p className="snx-muted" style={{ marginTop: open.checkIn ? 16 : 0 }}>Bạn nhập tỉ số các trận được phân công tới khi giải kết thúc. Hai bên phải điểm danh trước khi thi đấu: bên vắng mặt bị xử thua. Tỉ số trọng tài đã nhập sẽ bị khóa, không sửa lại được: nếu sai, đấu thủ gửi khiếu nại kết quả để Ban tổ chức / Quản trị viên xử lý.{open.assignedOnly ? ' Chỉ hiện các trận Ban tổ chức phân công cho bạn.' : ''}</p>
      <div className="snx-list">
        {sorted.map((m) => (
          <div key={m.matchId} className="snx-list-item" style={{ alignItems: 'flex-start' }}>
            <div style={{ minWidth: 92 }}><strong style={{ fontSize: 14 }}>{dateTime(m.startTime)}</strong><div className="snx-muted">{m.courtName || 'Chưa xếp sân'}</div></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ fontSize: 14 }}>{m.participant1Name || 'Chờ xác định'} <span className="snx-muted">vs</span> {m.participant2Name || 'Chờ xác định'}</strong>
              <div className="snx-muted">{[m.rootTournamentName !== m.tournamentName && m.tournamentName, m.roundName].filter(Boolean).join(' · ')}</div>
              <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                <span className="snx-badge snx-badge--blue">{ROLE_LABEL[roleOf(m)] || m.staffRole}</span>
                {m.isAssignedOfficial && <span className="snx-badge snx-badge--green">Được phân công trận này</span>}
                {String(m.status).toUpperCase() === 'FINISHED' && <span className="snx-badge snx-badge--gray">{m.scoredByReferee ? 'Đã khóa tỉ số' : 'Đã có kết quả'}</span>}
                {!finished(m) && m.participant1CheckedIn === false && m.participant1Name && <span className="snx-badge snx-badge--amber">{m.participant1Name} chưa điểm danh</span>}
                {!finished(m) && m.participant2CheckedIn === false && m.participant2Name && <span className="snx-badge snx-badge--amber">{m.participant2Name} chưa điểm danh</span>}
              </div>
            </div>
            {/* Ghi điểm từng pha: READY / CALLED chưa đá, IN_PLAY đang đá; không có liveState (chưa đủ 2 bên / đã xong) thì ẩn */}
            {!finished(m) && LIVE_ACTION[String(m.liveState || '').toUpperCase()] && (
              <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => setLiveId(m.matchId)}>
                {LIVE_ACTION[String(m.liveState).toUpperCase()]}
              </button>
            )}
            <button
              type="button"
              className="snx-btn snx-btn--primary snx-btn--sm"
              disabled={!m.participant1Name || !m.participant2Name || m.participant1Name === 'TBD' || m.participant2Name === 'TBD' || locked(m)}
              title={locked(m) ? 'Tỉ số trọng tài đã nhập không sửa được, sai thì đấu thủ gửi khiếu nại' : !m.participant1Name || !m.participant2Name ? 'Trận chưa đủ hai bên' : undefined}
              onClick={() => setScoring(m)}
            >
              {String(m.status).toUpperCase() === 'FINISHED' ? 'Sửa tỉ số' : 'Nhập tỉ số'}
            </button>
          </div>
        ))}
      </div>
      </>)}
      {liveId && <LiveScorer matchId={liveId} onClose={() => { setLiveId(null); matches.refresh?.() }} onFinished={() => matches.refresh?.()} />}
      {scoring && (
        <MatchScoreModal
          matchId={scoring.matchId}
          title={`Tỉ số: ${scoring.participant1Name} vs ${scoring.participant2Name}`}
          requireCheckIn
          onClose={() => setScoring(null)}
          onSubmit={async (payload) => {
            await updateMatchScore(scoring.matchId, payload)
            toast.success('Đã lưu tỉ số. Elo được tính sau khi hết thời gian khiếu nại.')
            setScoring(null)
            matches.refresh?.()
          }}
        />
      )}
    </div>
  )
}
