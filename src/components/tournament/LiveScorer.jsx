// Màn ghi điểm trực tiếp cho trọng tài / BTC (docs BE FE_LUONG_GIAI_DAU_MOI_DOT_2_5.md mục 6).
// Mỗi lần bấm gửi kèm lastSequence đang có, khóa nút tới khi API trả lời rồi vẽ lại theo kết quả: không tự cộng điểm trên máy.
// 409 = máy khác vừa ghi: error.data.data là tỉ số mới nhất, vẽ lại rồi cho bấm tiếp.
// Hai máy cùng mở trận: sự kiện liveScore (giống hệt data của GET /matches/{id}/live) giữ tỉ số khớp nhau.
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { getMatch, getTournamentParticipants } from '../../api/player/tournamentApi.js'
import { addLiveEvent, finishLive, getLiveScore, startMatch, undoLiveEvent } from '../../api/tournamentLiveApi.js'
import { watchTournament } from '../../api/realtimeHub.js'
import { confirmDialog } from '../common/confirm.js'
import './live.css'

const fold = (text) => String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')
// Bóng rổ ghi 1–3 điểm mỗi lần (BE nhận value 1..3), các môn khác 1 điểm
const isBasketball = (name) => /bong ro|basketball/.test(fold(name))
const EVENT_LABEL = { POINT: 'Ghi điểm', YELLOW_CARD: 'Thẻ vàng', RED_CARD: 'Thẻ đỏ', SERVE: 'Đổi giao', PERIOD_END: 'Hết hiệp' }
const sameId = (a, b) => String(a ?? '').toLowerCase() === String(b ?? '').toLowerCase()

// Người của 1 bên (cho thẻ đỏ): giải đội dùng teamMembers[].accountId, giải cá nhân dùng userId
function sidePlayers(rows, participantId) {
  const players = new Map()
  for (const row of rows.filter((item) => sameId(item.participantId, participantId))) {
    if (row.teamMembers?.length) row.teamMembers.forEach((member) => players.set(String(member.accountId), member.fullName))
    else if (row.userId) players.set(String(row.userId), row.fullName || row.username || 'Đấu thủ')
  }
  return [...players].map(([id, name]) => ({ id, name }))
}

export default function LiveScorer({ matchId, onClose, onFinished }) {
  const [score, setScore] = useState(null)
  const [detail, setDetail] = useState(null) // chi tiết trận: participant1Id / 2Id, sportName, tournamentId
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [roster, setRoster] = useState(null)
  const [redSide, setRedSide] = useState(0) // bên đang chọn người nhận thẻ đỏ
  const [tiebreak, setTiebreak] = useState({ a: '', b: '' })

  const load = useCallback(async () => {
    try {
      const [live, match] = await Promise.all([getLiveScore(matchId), getMatch(matchId)])
      setScore(live)
      setDetail(match)
      setError('')
    } catch (err) {
      setError(err?.message || 'Không tải được tỉ số trực tiếp.')
    }
  }, [matchId])
  // Như useApi: gọi tải sau effect (không setState đồng bộ trong effect)
  useEffect(() => { Promise.resolve().then(load) }, [load])

  const tournamentId = score?.tournamentId || detail?.tournamentId
  useEffect(() => watchTournament(tournamentId, {
    liveScore: (event) => { if (sameId(event?.matchId, matchId)) setScore(event) },
  }, { onReconnected: load }), [tournamentId, matchId, load])

  // Gửi 1 thao tác; result là tỉ số mới (data của API)
  const send = async (action, success) => {
    setBusy(true)
    try {
      const result = await action()
      if (result && typeof result === 'object' && 'lastSequence' in result) setScore(result)
      else await load()
      if (success) toast.success(success)
      return true
    } catch (err) {
      if (err?.status === 409 && err.data?.data) {
        setScore(err.data.data)
        toast.warning('Tỉ số vừa được cập nhật từ máy khác. Kiểm tra rồi bấm tiếp.')
      } else {
        toast.error(err?.message || 'Không ghi được.')
      }
      return false
    } finally {
      setBusy(false)
    }
  }
  const event = (payload) => send(() => addLiveEvent(matchId, { ...payload, lastSequence: score?.lastSequence ?? 0 }))

  const openRedCard = async (side) => {
    setRedSide(side)
    if (roster || !tournamentId) return
    try {
      setRoster(await getTournamentParticipants(tournamentId))
    } catch (err) {
      toast.error(err?.message || 'Không tải được danh sách người thi đấu.')
      setRedSide(0)
    }
  }
  const giveRedCard = async (player, isTeam) => {
    const ok = await confirmDialog(
      `${player.name} nhận thẻ đỏ: bị trừ điểm Fair Play khi trận có kết quả${isTeam ? ', và không được điểm danh trận kế tiếp của đội trong giải này' : ''}. Bấm nhầm thì hoàn tác trước khi chốt kết quả.`,
      { title: 'Xác nhận thẻ đỏ', confirmLabel: 'Rút thẻ đỏ', danger: true },
    )
    if (!ok) return
    if (await event({ type: 'RED_CARD', side: redSide, playerId: player.id })) setRedSide(0)
  }
  const finish = async () => {
    let body
    if (score.needsTiebreak) {
      const a = Number(tiebreak.a)
      const b = Number(tiebreak.b)
      if (tiebreak.a === '' || tiebreak.b === '' || a === b) { toast.error('Nhập tỉ số luân lưu (hai bên không được bằng nhau).'); return }
      body = { tiebreakP1: a, tiebreakP2: b }
    }
    if (!(await confirmDialog('Chốt kết quả trận này? Sau khi chốt không ghi điểm tiếp được; sai thì đấu thủ gửi khiếu nại.', { title: 'Chốt kết quả', confirmLabel: 'Chốt kết quả', danger: false }))) return
    if (await send(() => finishLive(matchId, body), 'Đã chốt kết quả trận.')) onFinished?.()
  }

  const names = [score?.player1 || detail?.participant1Name || 'Bên 1', score?.player2 || detail?.participant2Name || 'Bên 2']
  const sets = String(score?.scoringMode).toUpperCase() === 'SETS'
  const periods = score?.periods || []
  const current = periods.at(-1)
  const label = (score?.periodLabel || 'Hiệp').toLowerCase()
  const playing = String(score?.liveState || '').toUpperCase() === 'IN_PLAY'
  const finished = String(score?.status || '').toUpperCase() === 'FINISHED'
  const values = isBasketball(detail?.sportName) ? [1, 2, 3] : [1]
  const lockPoints = busy || !score || score.matchOver || finished
  const redRows = redSide && roster ? sidePlayers(roster, detail?.[`participant${redSide}Id`]) : []
  const redIsTeam = Boolean(roster?.some((row) => sameId(row.participantId, detail?.[`participant${redSide}Id`]) && row.teamId))

  return (
    <div className="snx-scorer" role="dialog" aria-modal="true" aria-label="Ghi điểm trực tiếp">
      <div className="snx-scorer-inner">
        <div className="snx-scorer-head">
          <div>
            <h2>{score ? `${score.roundName} · ${score.tournamentName}` : 'Ghi điểm trực tiếp'}</h2>
            <p>{[detail?.facilityName, score?.courtName].filter(Boolean).join(' · ') || 'Chưa xếp sân'}{playing ? ' · Đang đá' : finished ? ' · Đã kết thúc' : ''}</p>
          </div>
          <button type="button" className="snx-scorer-close" aria-label="Đóng" onClick={onClose}><span className="material-symbols-outlined">close</span></button>
        </div>

        {error && <div className="snx-alert snx-alert--error">{error}</div>}
        {!score && !error && <p className="snx-scorer-note">Đang tải tỉ số…</p>}

        {score && (
          <>
            {!playing && !finished && (
              <div className="snx-scorer-panel">
                <p className="snx-scorer-note">Trận chưa bắt đầu. Bấm Bắt đầu khi hai bên đã vào sân (ghi điểm đầu tiên cũng tự bắt đầu trận).</p>
                <button type="button" className="snx-scorer-small is-primary" disabled={busy} onClick={() => send(() => startMatch(matchId), 'Trận đã bắt đầu.')}>Bắt đầu trận</button>
              </div>
            )}

            <div className="snx-scorer-board">
              {[1, 2].map((side) => (
                <div key={side} className={`snx-scorer-side${score.server === side ? ' is-serving' : ''}`}>
                  <div className="snx-scorer-name" title={names[side - 1]}>{names[side - 1]}</div>
                  <div className="snx-scorer-total">{sets ? (side === 1 ? current?.scoreP1 : current?.scoreP2) ?? 0 : side === 1 ? score.score1 : score.score2}</div>
                  <div className="snx-scorer-sub">
                    {sets ? `Thắng ${side === 1 ? score.score1 : score.score2} ${label}` : `${score.periodLabel || 'Hiệp'} ${score.currentPeriod}`}
                    {score.server === side && ' · đang giao'}
                  </div>
                  <div className="snx-scorer-row">
                    {values.map((value) => (
                      <button key={value} type="button" className={`snx-scorer-btn${side === 2 ? ' is-side2' : ''}`} disabled={lockPoints} onClick={() => event({ type: 'POINT', side, value })}>+{value}</button>
                    ))}
                  </div>
                  <div className="snx-scorer-row">
                    {sets && <button type="button" className="snx-scorer-small" disabled={busy || finished || score.server === side} onClick={() => event({ type: 'SERVE', side })}>Giao</button>}
                    <button type="button" className="snx-scorer-small is-yellow" disabled={busy || finished} onClick={() => event({ type: 'YELLOW_CARD', side })}>Thẻ vàng</button>
                    <button type="button" className="snx-scorer-small is-red" disabled={busy || finished} onClick={() => openRedCard(side)}>Thẻ đỏ</button>
                  </div>
                </div>
              ))}
            </div>

            {periods.length > 0 && (
              <div className="snx-scorer-periods" aria-label={`Điểm từng ${label}`}>
                {periods.map((period, index) => <span key={index}>{period.isTiebreak ? 'Luân lưu' : `${score.periodLabel || 'Hiệp'} ${period.setNumber ?? index + 1}`}: {period.scoreP1}-{period.scoreP2}</span>)}
              </div>
            )}

            {redSide > 0 && (
              <div className="snx-scorer-panel">
                <strong>Chọn người nhận thẻ đỏ ({names[redSide - 1]})</strong>
                {!roster ? <p className="snx-scorer-note">Đang tải danh sách…</p> : redRows.length === 0
                  ? <p className="snx-scorer-note">Không tìm thấy người thi đấu của bên này.</p>
                  : <div className="snx-scorer-row">{redRows.map((player) => <button key={player.id} type="button" className="snx-scorer-small is-red" disabled={busy} onClick={() => giveRedCard(player, redIsTeam)}>{player.name}</button>)}</div>}
                <button type="button" className="snx-scorer-small" onClick={() => setRedSide(0)}>Thôi</button>
              </div>
            )}

            {!finished && (
              <div className="snx-scorer-row">
                <button type="button" className="snx-scorer-small" disabled={busy || !score.lastSequence} onClick={() => send(() => undoLiveEvent(matchId), 'Đã hoàn tác lượt vừa bấm.')}>Hoàn tác</button>
                {!sets && <button type="button" className="snx-scorer-small" disabled={busy || score.matchOver} onClick={async () => { if (await confirmDialog(`Kết thúc ${label} ${score.currentPeriod}?`, { title: `Hết ${label}`, confirmLabel: 'Đồng ý', danger: false })) event({ type: 'PERIOD_END' }) }}>Hết {label}</button>}
              </div>
            )}

            {score.matchOver && !finished && <p className="snx-scorer-note">Đã đủ điểm kết thúc trận: chốt kết quả, hoặc hoàn tác nếu bấm nhầm.</p>}
            {!finished && score.canFinish && (
              <div className="snx-scorer-panel">
                {score.needsTiebreak && (
                  <>
                    <strong>Đang hòa: nhập tỉ số luân lưu</strong>
                    <div className="snx-scorer-row">
                      <input type="number" min={0} inputMode="numeric" aria-label={`Luân lưu ${names[0]}`} value={tiebreak.a} onChange={(e) => setTiebreak({ ...tiebreak, a: e.target.value })} />
                      <input type="number" min={0} inputMode="numeric" aria-label={`Luân lưu ${names[1]}`} value={tiebreak.b} onChange={(e) => setTiebreak({ ...tiebreak, b: e.target.value })} />
                    </div>
                  </>
                )}
                <button type="button" className="snx-scorer-small is-primary" disabled={busy} onClick={finish}>Chốt kết quả</button>
              </div>
            )}
            {finished && <div className="snx-alert snx-alert--info">Trận đã có kết quả{score.winnerSide ? `: ${names[score.winnerSide - 1]} thắng` : ''}.</div>}

            {score.timeline?.length > 0 && (
              <div className="snx-scorer-panel">
                <strong>Diễn biến</strong>
                <ul className="snx-scorer-timeline">
                  {[...score.timeline].reverse().slice(0, 30).map((item, index) => (
                    <li key={index}>
                      {[`${score.periodLabel || 'Hiệp'} ${item.period}`, item.minute != null && `phút ${item.minute}`].filter(Boolean).join(', ')}: {EVENT_LABEL[item.type] || item.type}
                      {item.side ? ` · ${names[item.side - 1]}` : ''}{item.type === 'POINT' && item.value > 1 ? ` +${item.value}` : ''}{item.playerName ? ` (${item.playerName})` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
