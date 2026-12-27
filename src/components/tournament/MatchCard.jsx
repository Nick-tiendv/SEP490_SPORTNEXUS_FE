// Thẻ trận dùng chung cho 3 thể thức: mã trận · ngày · giờ · sân, 2 dòng đội kèm tỉ số, badge trạng thái.
// onClick: có thì thẻ bấm được (mỗi màn tự quyết: nhập tỉ số, xem chi tiết...). renderSideExtra(side): chèn nút sau tên đội.
import { STATE_LABEL, hasTeam, matchState, scoreOf, shortDate, shortTime, winnerSide } from './bracketModel.js'

const initials = (name) => name.trim().split(/\s+/).slice(-1)[0]?.[0]?.toUpperCase() || '?'

// showFacility: giải ở nhiều cơ sở thì ghi tên cơ sở trước tên sân
export default function MatchCard({ match, code = '', placeholder = {}, hovered = '', onHover, onClick, isFinal = false, renderSideExtra, showFacility = false }) {
  const state = matchState(match)
  const score = scoreOf(match)
  const winner = winnerSide(match)
  const meta = [code, shortDate(match.time), shortTime(match.time), showFacility && match.court ? [match.facilityName, match.court].filter(Boolean).join(' – ') : match.court].filter(Boolean).join(' · ')
  const note = [
    match.isDraw && 'Hòa',
    match.resultType === 'WALKOVER' && 'Xử thắng',
    match.resultType === 'RETIRED' && 'Bỏ cuộc',
    score.tiebreak && `Luân lưu ${score.tiebreak.a}-${score.tiebreak.b}`,
  ].filter(Boolean).join(' · ')
  // % thắng theo Elo: chỉ hiện khi trận chưa đá (đã đá thì dòng ghi chú dành cho kết quả)
  const odds = match.prediction && ['upcoming', 'due', 'called'].includes(state)
    ? `Khả năng thắng ${match.prediction.participant1WinPercent}% – ${match.prediction.participant2WinPercent}%`
    : ''
  const hot = hasTeam(match, hovered)
  const className = ['snx-bk-card', onClick && 'is-click', isFinal && 'is-final', hot && 'is-hot'].filter(Boolean).join(' ')
  const clickProps = onClick
    ? { role: 'button', tabIndex: 0, onClick: () => onClick(match), onKeyDown: (event) => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onClick(match) } } }
    : {}

  return (
    <div className={className} data-match={match.id} {...clickProps}>
      <div className="snx-bk-meta">
        <span title={meta}>{meta}</span>
        {!match.skeleton && <span className={`snx-bk-badge is-${state}`}>{STATE_LABEL[state]}</span>}
      </div>
      {['a', 'b'].map((key) => {
        const side = match[key] || {}
        const sideClass = ['snx-bk-side', winner === key && 'is-win', winner && winner !== key && side.name && 'is-lose', side.name && side.name === hovered && 'is-hot'].filter(Boolean).join(' ')
        return (
          <div
            key={key}
            className={sideClass}
            onMouseEnter={side.name && onHover ? () => onHover(side.name) : undefined}
            onMouseLeave={side.name && onHover ? () => onHover('') : undefined}
          >
            {side.name && <span className="snx-bk-avatar" aria-hidden="true">{side.avatarUrl ? <img src={side.avatarUrl} alt="" /> : initials(side.name)}</span>}
            <span className={`snx-bk-name${side.name ? '' : ' is-empty'}`} title={side.name || undefined}>
              {side.name || placeholder[key] || 'Chờ xác định'}
            </span>
            {side.name && renderSideExtra?.(side)}
            {score[key].length > 0 && (
              <span className="snx-bk-score">{score[key].map((value, i) => <b key={i}>{value}</b>)}</span>
            )}
          </div>
        )
      })}
      {note ? <div className="snx-bk-note">{note}</div> : odds && <div className="snx-bk-note is-odds" title={match.prediction.isLowConfidence ? 'Có bên chưa đủ 10 trận tính Elo, chỉ để tham khảo' : undefined}>{odds}</div>}
    </div>
  )
}
