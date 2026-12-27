// % thắng theo Elo của 2 bên (prediction của GET /matches/{id} và /bracket).
// prediction null (chưa đủ 2 bên, xử thua vắng mặt) thì không hiện gì. Trận đã đá: BE giữ Elo trước trận nên % không đổi.
// winner: 'a' | 'b' | '' (bên thắng khi trận đã xong) để gắn nhãn "Lật kèo" khi bên thắng có % dưới 50.
import './bracket.css'

export default function WinChanceBar({ prediction, nameA = 'Bên 1', nameB = 'Bên 2', winner = '' }) {
  if (!prediction) return null
  const a = prediction.participant1WinPercent
  const b = prediction.participant2WinPercent
  const upset = (winner === 'a' && a < 50) || (winner === 'b' && b < 50)
  const side = (name, elo, played) => (
    <div style={{ minWidth: 0 }}>
      <strong style={{ display: 'block', fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</strong>
      <span className="snx-muted" style={{ fontSize: 13 }}>Elo {elo ?? '—'} · {played ?? 0} trận</span>
    </div>
  )
  return (
    <div className={`snx-winbar${prediction.isLowConfidence ? ' is-low' : ''}`}>
      <div className="snx-row" style={{ alignItems: 'flex-start', gap: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 700 }}>Khả năng thắng theo Elo</span>
        {upset && <span className="snx-badge snx-badge--amber">Lật kèo</span>}
      </div>
      <div className="snx-winbar-track" role="img" aria-label={`${nameA} ${a}%, ${nameB} ${b}%`}>
        <span className="snx-winbar-a" style={{ width: `${a}%` }}>{a}%</span>
        <span className="snx-winbar-b" style={{ width: `${b}%` }}>{b}%</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {side(nameA, prediction.participant1Elo, prediction.participant1RatedMatches)}
        <div style={{ textAlign: 'right', minWidth: 0 }}>{side(nameB, prediction.participant2Elo, prediction.participant2RatedMatches)}</div>
      </div>
      {prediction.isLowConfidence && <small className="snx-muted">Có bên chưa đủ 10 trận tính Elo, chỉ để tham khảo.</small>}
    </div>
  )
}
