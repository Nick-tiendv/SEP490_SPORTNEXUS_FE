// Vòng bảng + loại trực tiếp: các bảng bên trái (đội theo thứ hạng, đội đi tiếp tô xanh) nối sang nhánh loại trực tiếp.
// BE chỉ sinh trận loại trực tiếp khi hết vòng bảng và xếp cặp theo hạt giống chung các bảng,
// nên trước đó nhánh hiện khung "Hạt giống k". Bên dưới: lịch và bảng xếp hạng từng bảng.
import { KnockoutLayer } from './KnockoutBracket.jsx'
import RoundRobinSchedule from './RoundRobinSchedule.jsx'
import StandingsTable from './StandingsTable.jsx'
import useBoxWidth from './useBoxWidth.js'
import { GAP, SLOT_H, columnWidth, knockoutLayout, knockoutSkeleton, qualifiedNames, sideNames } from './bracketModel.js'

const TOP = 48 // dòng tên cột + chỗ cho dòng "Vô địch"
const GROUP_GAP = 16
const groupHeight = (teams) => 68 + teams * 24

// Đội của bảng: theo bảng xếp hạng nếu có, không thì theo thứ tự xuất hiện trong lịch
function groupTeams(group, standings) {
  const rows = standings.find((item) => String(item.group || 'A') === group.name)?.rows
  if (rows?.length) return rows.map((row) => row.name)
  return [...new Set(group.matches.flatMap(sideNames))]
}

export default function GroupKnockoutView({ groups, knockout, standings = [], sportName = '', hovered = '', onHover, cardProps }) {
  const [boxRef, boxWidth] = useBoxWidth()
  const started = knockout.length > 0
  const rounds = started ? knockout : knockoutSkeleton(groups.length)
  const qualified = started ? new Set(knockout[0].matches.flatMap(sideNames)) : qualifiedNames(standings, groups.length)
  const colW = columnWidth(boxWidth, rounds.length + 1)
  const x0 = colW + GAP

  const teams = groups.map((group) => groupTeams(group, standings))
  const groupsH = teams.reduce((sum, list) => sum + groupHeight(list.length), 0) + GROUP_GAP * (groups.length - 1)
  const knockoutH = Math.max(...rounds.map((round) => round.matches.length)) * SLOT_H
  const height = TOP + Math.max(groupsH, knockoutH)
  const layout = knockoutLayout(rounds, { colW, x0, symmetric: false, top: TOP + (height - TOP - knockoutH) / 2 })

  // Vị trí từng bảng (xếp dọc, căn giữa theo chiều cao sơ đồ)
  const firstY = TOP + (height - TOP - groupsH) / 2
  const boxes = groups.map((group, i) => ({
    group,
    teams: teams[i],
    y: firstY + teams.slice(0, i).reduce((sum, list) => sum + groupHeight(list.length) + GROUP_GAP, 0),
    h: groupHeight(teams[i].length),
  }))
  // Đường nối: cạnh phải mỗi bảng → trục dọc giữa khe → cạnh trái mỗi trận vòng đầu
  const busX = colW + GAP / 2
  const ends = [...boxes.map((box) => box.y + box.h / 2), ...layout.firstRoundCenters]
  const bus = [
    ...boxes.map((box) => `M${colW} ${box.y + box.h / 2}H${busX}`),
    `M${busX} ${Math.min(...ends)}V${Math.max(...ends)}`,
    ...layout.firstRoundCenters.map((center) => `M${busX} ${center}H${x0}`),
  ]

  return (
    <>
      <div ref={boxRef} className="snx-bk-scroll">
        <div className="snx-bk-canvas" style={{ width: layout.width, height: height + 8 }}>
          <svg width={layout.width} height={height} aria-hidden="true">
            {bus.map((d) => <path key={d} d={d} className="snx-bk-link" />)}
          </svg>
          <div className="snx-bk-head" style={{ left: 0, width: colW }}>Vòng bảng</div>
          {boxes.map((box) => (
            <section key={box.group.name} className="snx-bk-group" style={{ left: 0, top: box.y, width: colW, height: box.h }}>
              <h4><strong>BẢNG {box.group.name}</strong> · vòng tròn · {box.group.matches.length} trận</h4>
              <ol>
                {box.teams.map((name, i) => (
                  <li
                    key={name}
                    className={[qualified.has(name) && 'is-in', name === hovered && 'is-hot'].filter(Boolean).join(' ') || undefined}
                    onMouseEnter={onHover ? () => onHover(name) : undefined}
                    onMouseLeave={onHover ? () => onHover('') : undefined}
                  >
                    <span>{i + 1}.</span><span title={name}>{name}</span>
                  </li>
                ))}
              </ol>
              <small>Xanh = vào vòng loại trực tiếp</small>
            </section>
          ))}
          <KnockoutLayer layout={layout} colW={colW} hovered={hovered} onHover={onHover} cardProps={cardProps} />
        </div>
      </div>
      {!started && (
        <p className="snx-bk-hint">
          Cặp đấu vòng loại trực tiếp được xếp khi vòng bảng kết thúc: hạt giống theo thứ hạng trong bảng (nhất bảng trước), cùng hạng thì so điểm, hiệu số, số ghi được.
        </p>
      )}
      {groups.map((group) => {
        const rows = standings.find((item) => String(item.group || 'A') === group.name)?.rows || []
        return (
          <div key={group.name} className="snx-bk-section">
            <h3>Bảng {group.name}</h3>
            <RoundRobinSchedule matches={group.matches} groupName={group.name} hovered={hovered} onHover={onHover} cardProps={cardProps} />
            <StandingsTable rows={rows} title={`Bảng xếp hạng bảng ${group.name}`} sportName={sportName} qualified={qualified} hovered={hovered} onHover={onHover} />
          </div>
        )
      })}
    </>
  )
}
