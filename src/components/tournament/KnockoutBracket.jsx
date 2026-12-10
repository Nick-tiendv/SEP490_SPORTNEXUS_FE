// Nhánh loại trực tiếp: các cột theo vòng, 2 nhánh đối xứng với chung kết ở giữa, đường nối dạng ngoặc (SVG).
// Khung hẹp không đủ chỗ cho 2 nhánh thì chuyển sang 1 nhánh trái → phải và cuộn ngang.
import MatchCard from './MatchCard.jsx'
import useBoxWidth from './useBoxWidth.js'
import { CARD_H, SYMMETRIC_MIN_BOX, columnWidth, hasTeam, isTree, knockoutLayout, winnerSide } from './bracketModel.js'

const isDecided = (match) => Boolean(match.winnerId || match.winnerName)

// Đường nối, tên vòng, thẻ trận và dòng "Vô địch" của một bố cục đã tính (dùng lại trong GroupKnockoutView)
export function KnockoutLayer({ layout, colW, hovered, onHover, cardProps }) {
  const final = layout.cards.find((card) => card.isFinal)
  const champion = final && winnerSide(final.match) ? final.match[winnerSide(final.match)].name : ''
  return (
    <>
      <svg width={layout.width} height={layout.height} aria-hidden="true">
        {layout.links.map((link) => {
          const hot = hasTeam(link.from, hovered) && hasTeam(link.to, hovered)
          return <path key={link.key} d={link.d} className={`snx-bk-link${hot ? ' is-hot' : isDecided(link.from) ? ' is-done' : ''}`} />
        })}
      </svg>
      {layout.headers.map((head, i) => (
        <div key={i} className="snx-bk-head" style={{ left: head.x, width: colW }}>{head.label}</div>
      ))}
      {final && (
        <div className="snx-bk-champion" style={{ left: final.x, top: final.y - 24, width: colW }} title={champion || undefined}>
          Vô địch: {champion || '?'}
        </div>
      )}
      {layout.cards.map((card) => (
        <div key={card.match.id} className="snx-bk-slot" style={{ left: card.x, top: card.y, width: colW, minHeight: CARD_H }}>
          <MatchCard
            match={card.match}
            code={card.code}
            placeholder={card.placeholder}
            isFinal={card.isFinal}
            hovered={hovered}
            onHover={onHover}
            {...(card.match.skeleton ? {} : cardProps?.(card.match))}
          />
        </div>
      ))}
    </>
  )
}

export default function KnockoutBracket({ rounds, hovered, onHover, cardProps }) {
  const [boxRef, boxWidth] = useBoxWidth()
  if (!rounds.length) return null
  const symmetric = rounds.length >= 2 && isTree(rounds) && (!boxWidth || boxWidth >= SYMMETRIC_MIN_BOX)
  const colW = columnWidth(boxWidth, symmetric ? 2 * rounds.length - 1 : rounds.length)
  const layout = knockoutLayout(rounds, { colW, symmetric })
  return (
    <div ref={boxRef} className="snx-bk-scroll">
      <div className="snx-bk-canvas" style={{ width: layout.width, height: layout.height + 8 }}>
        <KnockoutLayer layout={layout} colW={colW} hovered={hovered} onHover={onHover} cardProps={cardProps} />
      </div>
    </div>
  )
}
