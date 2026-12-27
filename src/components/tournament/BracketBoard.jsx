// Sơ đồ thi đấu theo thể thức, nhận ra từ dữ liệu trận: loại trực tiếp / vòng tròn (1 bảng) / vòng bảng + loại trực tiếp.
// rounds: kết quả toBracket; standings: GET /standings ([{ group, rows }]); cardProps(match): { onClick, renderSideExtra } cho thẻ trận.
// Rê chuột vào một đội: làm nổi các trận và đường nối của đội đó.
import { useState } from 'react'
import './bracket.css'
import GroupKnockoutView from './GroupKnockoutView.jsx'
import KnockoutBracket from './KnockoutBracket.jsx'
import RoundRobinSchedule from './RoundRobinSchedule.jsx'
import StandingsTable from './StandingsTable.jsx'
import { splitBracket } from './bracketModel.js'

export default function BracketBoard({ rounds = [], standings = [], sportName = '', cardProps }) {
  const [hovered, setHovered] = useState('')
  const { kind, groups, knockout } = splitBracket(rounds)
  // Giải ở từ 2 cơ sở: thẻ trận ghi cả tên cơ sở cạnh tên sân (2 cơ sở cùng có "Sân 1")
  const facilities = new Set(rounds.flatMap((round) => (round.matches || []).map((m) => m.facilityName)).filter(Boolean))
  const withFacility = facilities.size > 1 ? (match) => ({ ...cardProps?.(match), showFacility: true }) : cardProps
  const shared = { hovered, onHover: setHovered, cardProps: withFacility }
  return (
    <div className={`snx-bk${hovered ? ' has-hover' : ''}`}>
      {kind === 'knockout' && <KnockoutBracket rounds={knockout} {...shared} />}
      {kind === 'roundRobin' && (
        <>
          <RoundRobinSchedule matches={groups[0].matches} {...shared} />
          <StandingsTable rows={standings[0]?.rows || []} sportName={sportName} hovered={hovered} onHover={setHovered} />
        </>
      )}
      {kind === 'groupKnockout' && <GroupKnockoutView groups={groups} knockout={knockout} standings={standings} sportName={sportName} {...shared} />}
    </div>
  )
}
