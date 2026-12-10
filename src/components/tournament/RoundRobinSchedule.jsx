// Lịch vòng tròn chia theo lượt: mỗi lượt một cột "Lượt X · ngày" (màn hẹp xếp dọc), bên dưới là thẻ trận của lượt.
import MatchCard from './MatchCard.jsx'
import { roundRobinCodes, roundRobinLegs } from './bracketModel.js'

export default function RoundRobinSchedule({ matches, groupName = '', hovered, onHover, cardProps }) {
  if (!matches.length) return null
  const codes = roundRobinCodes(matches, groupName)
  return (
    <div className="snx-bk-legs">
      {roundRobinLegs(matches).map((leg) => (
        <section key={leg.leg} className="snx-bk-leg">
          <h4>Lượt {leg.leg}{leg.date ? ` · ${leg.date}` : ''}</h4>
          <div>
            {leg.matches.map((match) => (
              <MatchCard key={match.id} match={match} code={codes.get(match.id)} hovered={hovered} onHover={onHover} {...cardProps?.(match)} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
