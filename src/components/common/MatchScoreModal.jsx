import { useState } from 'react'
import { toast } from 'sonner'
import { useApi } from '../../hooks/useApi.js'
import { getMatch, getTournamentParticipants } from '../../api/player/tournamentApi.js'
import { buildScorePayload, checkInGate, scoreLayout } from '../../CourtOwner/Tournament/tournamentRules.js'

const RESULT_TYPES = [
  ['NORMAL', 'Thi đấu bình thường'],
  ['WALKOVER', 'Xử thắng (đối thủ không ra sân)'],
  ['RETIRED', 'Bỏ cuộc giữa trận'],
]
const fold = (text) => String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')
const isFootball = (name) => /bong da|futsal|football|soccer/.test(fold(name))

// Nhập tỉ số một trận giải (trọng tài nhập điểm, BTC sửa tỉ số khi xử lý khiếu nại).
// onSubmit(payload, note) trả Promise; payload đúng body PUT /matches/{id}/score. withNote: hiện ô ghi chú (khiếu nại).
// requireCheckIn: trận chưa có kết quả thì chỉ nhập tỉ số khi cả hai bên đã điểm danh (trọng tài), xem checkInGate.
// isGroupStage: trận vòng bảng (true / false; null = không biết). Vòng bảng được hòa thì không hiện hiệp phụ / luân lưu.
// selfReport: đấu thủ tự báo tỉ số (POST /score-report): chỉ thi đấu bình thường, không có xử thắng / bỏ cuộc.
// Lỗi 409 (người khác vừa thao tác trên trận): giữ hộp thoại, tải lại trận để người dùng xem rồi gửi lại.
export default function MatchScoreModal({ matchId, title = 'Nhập tỉ số', submitLabel = 'Lưu tỉ số', withNote = false, requireCheckIn = false, isGroupStage = null, selfReport = false, onSubmit, onClose }) {
  const match = useApi(() => getMatch(matchId), [matchId], { initialData: null })
  const m = match.data
  // Chi tiết trận có participant1CheckedIn / participant2CheckedIn (điểm danh theo trận) thì không cần tải danh sách người tham gia
  const perMatch = typeof m?.participant1CheckedIn === 'boolean' && typeof m?.participant2CheckedIn === 'boolean'
  const roster = useApi(() => getTournamentParticipants(m.tournamentId), [m?.tournamentId], { initialData: [], enabled: requireCheckIn && !!m?.tournamentId && !perMatch })
  const side = (n) => ({ id: m[`participant${n}Id`], name: m[`participant${n}Name`], checkedIn: perMatch ? m[`participant${n}CheckedIn`] : null })
  const gate = requireCheckIn && m && String(m.status).toUpperCase() !== 'FINISHED'
    ? checkInGate([side(1), side(2)], roster.data)
    : null
  const gateMode = gate?.mode || 'OK'
  const gateLoading = requireCheckIn && roster.loading
  // Tỉ số cũ (nếu có) điền sẵn khi chi tiết trận về; người dùng sửa thì giữ bản đang sửa
  const [edited, setEdited] = useState(null)
  const savedSets = (m?.scores || []).filter((s) => !s.isTiebreak).map((s) => ({ a: String(s.scoreP1 ?? ''), b: String(s.scoreP2 ?? '') }))
  const rawSets = edited || (savedSets.length ? savedSets : [{ a: '', b: '' }])
  const [pickedType, setResultType] = useState('NORMAL')
  const [pickedWinner, setWinnerId] = useState('')
  // Thiếu một bên điểm danh: chỉ được xử thắng cho bên có mặt
  const resultType = gateMode === 'WALKOVER_ONLY' ? 'WALKOVER' : pickedType
  const winnerId = gateMode === 'WALKOVER_ONLY' ? gate.present[0].id : pickedWinner
  const [tiebreak, setTiebreak] = useState({ a: '', b: '' })
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  // Giới hạn điểm theo môn (match.scoring của BE): số hiệp tối đa, điểm tối đa một hiệp, mốc thắng, luân lưu.
  // Thiếu scoring (BE cũ) thì giữ cách cũ: tối đa 5 hiệp, không giới hạn điểm, luân lưu cho bóng đá.
  const scoring = m?.scoring || null
  // Giải có thể thức: số ván / hiệp cố định, khóa ván thừa, hiệp phụ và luân lưu theo thể thức (scoreLayout); không có thì nhập tự do như cũ
  const layout = scoreLayout(scoring, rawSets, { isGroupStage })
  const sets = layout ? layout.rows : rawSets
  const periodLabel = scoring?.periodLabel || 'Hiệp'
  const maxPeriods = Number(scoring?.maxPeriods) || 5
  const maxPoints = Number(scoring?.maxPointsPerPeriod) || null
  const maxShootout = Number(scoring?.maxPenaltyShootoutGoals) || null
  const clampScore = (value, max, what = `một ${periodLabel.toLowerCase()}`) => {
    if (max && value !== '' && Number(value) > max) {
      toast.warning(`Môn ${m?.sportName || 'này'} điểm tối đa ${what} là ${max}.`)
      return String(max)
    }
    return value
  }
  const updateSet = (index, changes) => setEdited(sets.map((set, i) => (i === index ? { ...set, ...changes } : set)))
  const totals = sets.reduce((sum, set) => ({ a: sum.a + (Number(set.a) || 0), b: sum.b + (Number(set.b) || 0) }), { a: 0, b: 0 })
  const filled = sets.some((set) => set.a !== '' || set.b !== '')
  // Hòa tổng điểm: môn có luân lưu (bóng đá) thì hiện ô luân lưu; loại trực tiếp phải có, vòng bảng được hòa (để trống)
  const allowsShootout = scoring ? scoring.allowsPenaltyShootout === true : isFootball(m?.sportName)
  const showTiebreak = resultType === 'NORMAL' && (layout ? layout.showShootout : filled && totals.a === totals.b && allowsShootout)
  const target = Number(scoring?.targetPoints) || null
  const decidingTarget = Number(scoring?.decidingPeriodTargetPoints) || null
  const targetHint = target
    ? `Bên thắng mỗi ${periodLabel.toLowerCase()} phải đạt tối thiểu ${target} điểm${scoring?.winByTwo ? ', cách biệt 2' : ''}${decidingTarget ? ` (${periodLabel.toLowerCase()} quyết định: ${decidingTarget} điểm)` : ''}.`
    : ''

  const submit = async (event) => {
    event.preventDefault()
    if (gateMode === 'BLOCKED') { toast.error(gate.message); return }
    const { payload, error } = buildScorePayload({ resultType, sets: layout ? layout.submitRows : sets, winnerId, tiebreak: showTiebreak ? tiebreak : { a: '', b: '' } })
    if (error) { toast.error(error); return }
    setBusy(true)
    try {
      await onSubmit(payload, note.trim())
    } catch (err) {
      if (err?.status === 409) {
        toast.warning(`${err.message} Trận vừa được tải lại, kiểm tra rồi gửi lại nếu cần.`)
        match.refresh()
      } else {
        toast.error(err?.message || 'Không lưu được tỉ số.')
      }
    } finally {
      setBusy(false)
    }
  }

  const sides = [[m?.participant1Id, m?.participant1Name], [m?.participant2Id, m?.participant2Name]].filter(([id]) => id)

  return (
    <div className="snx-modal-backdrop" role="presentation">
      <form className="snx-modal" role="dialog" aria-modal="true" aria-labelledby="match-score-title" onSubmit={submit}>
        <div className="snx-modal-head">
          <div>
            <h2 id="match-score-title" className="snx-card-title">{title}</h2>
            {m && <p className="snx-card-subtitle">{[m.tournamentName, m.roundName].filter(Boolean).join(' · ')}</p>}
          </div>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" aria-label="Đóng" onClick={onClose}><span className="material-symbols-outlined">close</span></button>
        </div>
        {match.loading && !m && <p className="snx-muted">Đang tải trận đấu…</p>}
        {match.error && <div className="snx-alert snx-alert--error">{match.error}</div>}
        {m && (
          <div className="snx-stack">
            <p style={{ margin: 0, fontSize: 15 }}><strong>{m.participant1Name || 'Bên 1'}</strong> <span className="snx-muted">vs</span> <strong>{m.participant2Name || 'Bên 2'}</strong></p>
            {gateMode !== 'OK' && (
              <div className={`snx-alert ${gateMode === 'BLOCKED' ? 'snx-alert--error' : 'snx-alert--info'}`}>
                {gate.message} Điểm danh ở tab “Điểm danh” của giải.
              </div>
            )}
            {selfReport
              ? <div className="snx-alert snx-alert--info">Nhập điểm theo thứ tự trên: cột trái luôn là {m.participant1Name || 'bên 1'}, kể cả khi bạn là bên 2. Đối thủ xác nhận thì kết quả được chốt.</div>
              : (
                <label className="snx-field">Kết quả
                  <select className="snx-select" value={resultType} disabled={gateMode !== 'OK'} onChange={(e) => setResultType(e.target.value)}>
                    {RESULT_TYPES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                  </select>
                </label>
              )}
            {resultType !== 'WALKOVER' && (
              <div className="snx-field">
                <span>Tỉ số từng {periodLabel.toLowerCase()} ({m.participant1Name || 'Bên 1'} – {m.participant2Name || 'Bên 2'}){maxPoints ? ` · tối đa ${maxPoints} điểm / ${periodLabel.toLowerCase()}` : ''}</span>
                {sets.map((set, index) => {
                  const item = layout?.items[index]
                  const rowLabel = item?.label || `${periodLabel} ${index + 1}`
                  const locked = item?.locked === true
                  return (
                    <div key={index} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr 32px', gap: 8, alignItems: 'center', marginBottom: 6, opacity: locked ? 0.5 : 1 }}>
                      <span className="snx-muted">{rowLabel}</span>
                      <input className="snx-input" type="number" min={0} max={maxPoints || undefined} disabled={locked} aria-label={`${rowLabel} bên 1`} value={set.a} onChange={(e) => updateSet(index, { a: clampScore(e.target.value, maxPoints) })} />
                      <input className="snx-input" type="number" min={0} max={maxPoints || undefined} disabled={locked} aria-label={`${rowLabel} bên 2`} value={set.b} onChange={(e) => updateSet(index, { b: clampScore(e.target.value, maxPoints) })} />
                      {(layout ? item?.removable : sets.length > 1) && (
                        <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" aria-label={`Xóa ${rowLabel.toLowerCase()}`} onClick={() => setEdited(sets.filter((_, i) => i !== index))}><span className="material-symbols-outlined">close</span></button>
                      )}
                    </div>
                  )
                })}
                {targetHint && <small className="snx-muted">{targetHint}</small>}
                {layout?.items.some((i) => i.locked) && <small className="snx-muted">Đã có bên thắng đủ số {periodLabel.toLowerCase()}, các {periodLabel.toLowerCase()} còn lại không cần nhập.</small>}
                {layout?.isDraw && resultType === 'NORMAL' && <small className="snx-muted">Trận vòng bảng hòa: ghi nhận Hòa, không có bên thắng.</small>}
                {layout
                  ? layout.canAddExtra && <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" style={{ alignSelf: 'flex-start' }} onClick={() => setEdited([...sets, { a: '', b: '' }])}>+ Thêm hiệp phụ</button>
                  : sets.length < maxPeriods && <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" style={{ alignSelf: 'flex-start' }} onClick={() => setEdited([...sets, { a: '', b: '' }])}>+ Thêm {periodLabel.toLowerCase()}</button>}
              </div>
            )}
            {showTiebreak && (
              <div className="snx-field">
                <span>Luân lưu (để trống nếu trận vòng bảng được hòa)</span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input className="snx-input" type="number" min={0} max={maxShootout || undefined} aria-label="Luân lưu bên 1" value={tiebreak.a} onChange={(e) => setTiebreak({ ...tiebreak, a: clampScore(e.target.value, maxShootout, 'luân lưu') })} />
                  <input className="snx-input" type="number" min={0} max={maxShootout || undefined} aria-label="Luân lưu bên 2" value={tiebreak.b} onChange={(e) => setTiebreak({ ...tiebreak, b: clampScore(e.target.value, maxShootout, 'luân lưu') })} />
                </div>
              </div>
            )}
            {resultType !== 'NORMAL' && (
              <label className="snx-field">{resultType === 'WALKOVER' ? 'Bên được xử thắng' : 'Bên thắng (bên còn lại bỏ cuộc)'}
                <select className="snx-select" value={winnerId} disabled={gateMode !== 'OK'} onChange={(e) => setWinnerId(e.target.value)}>
                  <option value="">Chọn bên thắng</option>
                  {sides.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
            )}
            {withNote && (
              <label className="snx-field">Ghi chú gửi người khiếu nại
                <textarea className="snx-input" rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ví dụ: Đã đối chiếu biên bản trọng tài, sửa tỉ số set 2." />
              </label>
            )}
          </div>
        )}
        <div className="snx-modal-foot">
          <button type="button" className="snx-btn snx-btn--secondary" onClick={onClose}>Hủy</button>
          <button type="submit" className="snx-btn snx-btn--primary" disabled={busy || !m || gateLoading || gateMode === 'BLOCKED'}>{busy ? 'Đang lưu…' : submitLabel}</button>
        </div>
      </form>
    </div>
  )
}
