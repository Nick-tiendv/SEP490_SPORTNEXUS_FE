// Sơ đồ nhánh đấu dạng cây: mỗi trận vòng sau nằm giữa 2 trận vòng trước, có đường nối.
// Chỉ dùng cho loại trực tiếp (mỗi vòng sau bằng nửa vòng trước, trận xếp theo matchIndex: trận j vòng sau
// nhận người thắng của trận 2j và 2j+1 vòng trước). Vòng bảng / vòng tròn: các cột xếp thường, không có đường nối.
import { useEffect, useRef, useState } from 'react'

const COL_W = 220 // bề rộng cột trận mặc định (chưa đo được khung)
const COL_MIN = 170 // hẹp hơn thì cuộn ngang thay vì bóp thẻ trận
const COL_MAX = 320 // khung rộng: thẻ trận không kéo quá dài
const GAP = 56 // khoảng giữa 2 cột (chỗ vẽ đường nối)
const CARD_H = 112 // chiều cao ô dành cho mỗi trận (thẻ trận nằm giữa ô)
const SLOT_GAP = 16 // khoảng dọc giữa 2 trận vòng đầu
const HEAD = 32 // dòng tên vòng

const isTreeBracket = (rounds) =>
  rounds.length > 0 &&
  rounds.every((round) => round.stage !== 'GROUP') &&
  rounds.every((round, i) => i === 0 || round.matches.length * 2 === rounds[i - 1].matches.length)

const decided = (match) => Boolean(match.winnerId || match.winnerName)

// Đo bề rộng khung chứa để sơ đồ vừa khung (cập nhật khi đổi cỡ cửa sổ)
function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}

export default function BracketView({ rounds, renderMatch }) {
  const [boxRef, boxWidth] = useWidth()
  if (!isTreeBracket(rounds)) {
    return (
      <div ref={boxRef} style={{ display: 'flex', gap: '20px', overflowX: 'auto', paddingBottom: '6px' }}>
        {rounds.map((round) => (
          <div key={round.label} style={{ minWidth: '210px', display: 'flex', flexDirection: 'column', justifyContent: 'space-around', gap: '14px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0F172A', textAlign: 'center', textTransform: 'uppercase' }}>{round.label}</div>
            {round.matches.map((match) => <div key={match.id}>{renderMatch(match)}</div>)}
          </div>
        ))}
      </div>
    )
  }

  // Tâm dọc của từng trận: vòng đầu xếp đều, vòng sau = giữa 2 trận nuôi nó
  const centers = []
  rounds.forEach((round, r) => {
    centers.push(round.matches.map((_, j) => (r === 0
      ? HEAD + j * (CARD_H + SLOT_GAP) + CARD_H / 2
      : (centers[r - 1][2 * j] + centers[r - 1][2 * j + 1]) / 2)))
  })
  // Chia đều bề rộng khung cho các vòng; khung quá hẹp thì giữ tối thiểu và cuộn ngang
  const colW = boxWidth ? Math.min(COL_MAX, Math.max(COL_MIN, (boxWidth - GAP * (rounds.length - 1)) / rounds.length)) : COL_W
  const colX = (r) => r * (colW + GAP)
  const width = colX(rounds.length - 1) + colW
  const height = HEAD + rounds[0].matches.length * (CARD_H + SLOT_GAP) - SLOT_GAP

  return (
    <div ref={boxRef} style={{ overflowX: 'auto', paddingBottom: '6px' }}>
      <div style={{ position: 'relative', width, height, margin: '0 auto' }}>
        {/* Đường nối: từ cạnh phải trận vòng trước → giữa khe → lên / xuống → cạnh trái trận vòng sau. Nhánh đã có người thắng tô xanh */}
        <svg width={width} height={height} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} aria-hidden="true">
          {rounds.slice(1).map((round, i) => round.matches.map((match, j) => [2 * j, 2 * j + 1].map((child) => {
            const r = i + 1
            const from = rounds[r - 1].matches.at(child)
            const x1 = colX(r - 1) + colW
            const mid = x1 + GAP / 2
            return (
              <path
                key={`${match.id}-${child}`}
                d={`M${x1} ${centers[r - 1][child]}H${mid}V${centers[r][j]}H${colX(r)}`}
                fill="none"
                stroke={from && decided(from) ? '#16A34A' : '#CBD5E1'}
                strokeWidth="2"
              />
            )
          })))}
        </svg>
        {rounds.map((round, r) => (
          <div key={round.label}>
            <div style={{ position: 'absolute', left: colX(r), top: 0, width: colW, fontSize: '12.5px', fontWeight: 700, color: '#0F172A', textAlign: 'center', textTransform: 'uppercase' }}>{round.label}</div>
            {round.matches.map((match, j) => (
              <div key={match.id} style={{ position: 'absolute', left: colX(r), top: centers[r][j] - CARD_H / 2, width: colW, height: CARD_H, display: 'flex', alignItems: 'center' }}>
                <div style={{ width: '100%' }}>{renderMatch(match)}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
