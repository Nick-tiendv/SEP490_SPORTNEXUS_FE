// Dữ liệu hiển thị sơ đồ thi đấu, tính từ rounds của toBracket (src/api/admin/tournamentApi.js).
// Chỉ đọc kết quả BE trả về: không tự xếp lịch, tính điểm hay đẩy đội đi tiếp.
import { isMatchWinner } from '../../api/admin/tournamentApi.js'

// BE lưu loạt luân lưu như một hiệp số 99 (SportScoringRules.TiebreakSetNumber)
const TIEBREAK_SET = 99

export const sideNames = (match) => [match?.a?.name, match?.b?.name].filter(Boolean)
export const hasTeam = (match, name) => Boolean(name) && sideNames(match).includes(name)

const isDone = (match) => /FINISH|COMPLETE/i.test(match.status) || Boolean(match.winnerId || match.winnerName) || match.isDraw

// bye | done | confirming | live | called | due | upcoming. Trận đang đá vẫn là SCHEDULED: đọc liveState.
// Xét PENDING_CONFIRM trước liveState vì trận chờ xác nhận tỉ số vẫn còn liveState.
export function matchState(match, now = Date.now()) {
  if (match.isBye) return 'bye'
  if (isDone(match)) return 'done'
  if (String(match.status).toUpperCase() === 'PENDING_CONFIRM') return 'confirming'
  if (match.liveState === 'IN_PLAY') return 'live'
  if (match.liveState === 'CALLED') return 'called'
  const start = Date.parse(match.time)
  return match.liveState === 'READY' && Number.isFinite(start) && start <= now ? 'due' : 'upcoming'
}
export const STATE_LABEL = {
  bye: 'Miễn đấu', done: 'Kết thúc', confirming: 'Chờ xác nhận tỉ số', live: 'Đang đấu', called: 'Mời ra sân', due: 'Tới giờ', upcoming: 'Sắp đấu',
}

// Tỉ số từng bên: các hiệp (bỏ hiệp luân lưu) và luân lưu nếu có
export function scoreOf(match) {
  const sets = (match.sets || []).filter((set) => set.set !== TIEBREAK_SET && (set.a != null || set.b != null))
  const shootout = (match.sets || []).find((set) => set.set === TIEBREAK_SET)
  const tiebreak = shootout ? { a: shootout.a, b: shootout.b } : match.tiebreakA != null && match.tiebreakB != null ? { a: match.tiebreakA, b: match.tiebreakB } : null
  const pick = (key, single) => (sets.length ? sets.map((set) => set[key] ?? 0) : single != null ? [single] : [])
  return { a: pick('a', match.scoreA), b: pick('b', match.scoreB), tiebreak }
}
export const winnerSide = (match) => (isMatchWinner(match, match.a) ? 'a' : isMatchWinner(match, match.b) ? 'b' : '')

// dd/MM và HH:mm theo giờ Việt Nam (en-GB cho đúng dạng 09/01, 08:00 ở mọi trình duyệt / Node)
const VN_TIME = { timeZone: 'Asia/Ho_Chi_Minh' }
export const shortDate = (value) => {
  const date = new Date(value)
  return value && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('en-GB', { ...VN_TIME, day: '2-digit', month: '2-digit' }) : ''
}
export const shortTime = (value) => {
  const date = new Date(value)
  return value && !Number.isNaN(date.getTime()) ? date.toLocaleTimeString('en-GB', { ...VN_TIME, hour: '2-digit', minute: '2-digit', hour12: false }) : ''
}

// ---------- Tách thể thức ----------
// Vòng tròn = 1 bảng, không có loại trực tiếp. Vòng bảng + loại trực tiếp = từ 2 bảng hoặc có cả 2 giai đoạn.
export function splitBracket(rounds = []) {
  const groupRounds = rounds.filter((round) => round.stage === 'GROUP')
  const knockout = rounds.filter((round) => round.stage !== 'GROUP')
  const groups = new Map()
  for (const round of groupRounds) {
    const name = round.groupName || 'A'
    groups.set(name, [...(groups.get(name) || []), ...round.matches])
  }
  const groupList = [...groups.entries()].sort((x, y) => x[0].localeCompare(y[0])).map(([name, matches]) => ({ name, matches: [...matches].sort((x, y) => x.order - y.order) }))
  const kind = !groupList.length ? 'knockout' : groupList.length === 1 && !knockout.length ? 'roundRobin' : 'groupKnockout'
  return { kind, groups: groupList, knockout }
}

// ---------- Loại trực tiếp ----------
// Cây đúng: mỗi vòng sau bằng nửa vòng trước, trận j vòng sau nhận người thắng trận 2j và 2j+1 (thứ tự matchIndex)
export const isTree = (rounds) =>
  rounds.length > 0 && rounds.every((round, i) => i === 0 || round.matches.length * 2 === rounds[i - 1].matches.length)

// Mã trận theo khoảng cách tới chung kết: CK, BK1, TK3, V16-5…
export function matchCode(fromFinal, index) {
  if (fromFinal === 0) return 'CK'
  const prefix = fromFinal === 1 ? 'BK' : fromFinal === 2 ? 'TK' : `V${2 ** (fromFinal + 1)}-`
  return `${prefix}${index + 1}`
}

// Số đấu thủ vào vòng loại trực tiếp sau vòng bảng: lũy thừa 2 lớn nhất ≤ 2 × số bảng (như BE)
export function qualifierCount(groupCount) {
  let count = 2
  while (count * 2 <= groupCount * 2) count *= 2
  return count
}
// Thứ tự hạt giống trên nhánh (1 gặp n, 2 gặp n-1…), giống SeedOrder của BE
export function seedOrder(size) {
  let order = [1]
  while (order.length < size) {
    const total = order.length * 2
    order = order.flatMap((seed) => [seed, total + 1 - seed])
  }
  return order
}

// Khung loại trực tiếp khi vòng bảng chưa xong (BE chỉ sinh trận sau khi hết vòng bảng)
export function knockoutSkeleton(groupCount) {
  const size = qualifierCount(groupCount)
  const order = seedOrder(size)
  const rounds = []
  for (let count = size / 2, r = 0; count >= 1; count /= 2, r++) {
    const fromFinal = Math.log2(count)
    rounds.push({
      label: fromFinal === 0 ? 'Chung kết' : fromFinal === 1 ? 'Bán kết' : fromFinal === 2 ? 'Tứ kết' : `Vòng 1/${count}`,
      stage: 'KNOCKOUT',
      matches: Array.from({ length: count }, (_, j) => ({
        id: `seed-${r}-${j}`,
        skeleton: true,
        a: { name: '' },
        b: { name: '' },
        sets: [],
        status: '',
        seedA: r === 0 ? order[2 * j] : null,
        seedB: r === 0 ? order[2 * j + 1] : null,
      })),
    })
  }
  return rounds
}

// Kích thước sơ đồ: cột thẻ trận co theo khung trong [COL_MIN, COL_MAX], khoảng giữa 2 cột GAP (chỗ vẽ đường nối)
export const COL_MIN = 200
const COL_MAX = 250
export const GAP = 44
export const SLOT_H = 124 // chiều cao ô dành cho mỗi trận vòng đầu
export const CARD_H = 104 // chiều cao thẻ trận (thẻ nằm giữa ô)
export const columnWidth = (boxWidth, cols) =>
  boxWidth ? Math.min(COL_MAX, Math.max(COL_MIN, (boxWidth - GAP * (cols - 1)) / cols)) : COL_MIN

// Chữ hiện ở ô chưa có đội
function placeholders(rounds, r, j, codes) {
  const match = rounds[r].matches[j]
  if (match.skeleton && r === 0) return { a: `Hạt giống ${match.seedA}`, b: `Hạt giống ${match.seedB}` }
  if (r > 0 && codes) return { a: `Thắng ${codes[r - 1][2 * j]}`, b: `Thắng ${codes[r - 1][2 * j + 1]}` }
  const empty = match.isBye ? 'Miễn đấu' : 'Chờ xác định'
  return { a: empty, b: empty }
}

/**
 * Vị trí thẻ trận và đường nối của nhánh loại trực tiếp.
 * symmetric: nửa trên của nhánh bên trái, nửa dưới bên phải, chung kết ở giữa (cần ≥ 2 vòng).
 * top: tung độ bắt đầu vùng thẻ (dòng tên vòng nằm ở y = 0). x0: dời cả nhánh sang phải.
 */
export function knockoutLayout(rounds, { colW, gap = GAP, slotH = SLOT_H, cardH = CARD_H, top = 48, x0 = 0, symmetric = true }) {
  const R = rounds.length
  const tree = isTree(rounds)
  const sym = symmetric && tree && R >= 2
  const codes = tree ? rounds.map((round, r) => round.matches.map((_, j) => matchCode(R - 1 - r, j))) : null
  const firstCount = rounds[0]?.matches.length || 0
  const rows = sym ? firstCount / 2 : Math.max(...rounds.map((round) => round.matches.length), 0)
  const colX = (c) => x0 + c * (colW + gap)
  const colOf = (r, j) => (!sym ? r : r === R - 1 ? R - 1 : j < rounds[r].matches.length / 2 ? r : 2 * (R - 1) - r)
  const cols = sym ? 2 * R - 1 : R

  // Tâm dọc: vòng đầu xếp đều (mỗi nửa nhánh đếm lại từ 0), vòng sau nằm giữa 2 trận nuôi nó
  const centers = []
  rounds.forEach((round, r) => {
    centers.push(round.matches.map((_, j) => {
      if (r === 0 || !tree) {
        const local = sym ? j % rows : j
        return top + local * slotH + slotH / 2
      }
      return (centers[r - 1][2 * j] + centers[r - 1][2 * j + 1]) / 2
    }))
  })

  const cards = rounds.flatMap((round, r) => round.matches.map((match, j) => ({
    match,
    x: colX(colOf(r, j)),
    y: centers[r][j] - cardH / 2,
    code: codes ? codes[r][j] : `Trận ${j + 1}`,
    placeholder: placeholders(rounds, r, j, codes),
    isFinal: tree && r === R - 1,
  })))

  const links = []
  if (tree) {
    for (let r = 1; r < R; r++) {
      rounds[r].matches.forEach((parent, j) => [2 * j, 2 * j + 1].forEach((childIndex) => {
        const child = rounds[r - 1].matches[childIndex]
        const cc = colOf(r - 1, childIndex)
        const pc = colOf(r, j)
        const fromLeft = cc < pc
        const x1 = fromLeft ? colX(cc) + colW : colX(cc)
        const x2 = fromLeft ? colX(pc) : colX(pc) + colW
        const mid = fromLeft ? x1 + gap / 2 : x1 - gap / 2
        links.push({ key: `${parent.id}-${childIndex}`, from: child, to: parent, d: `M${x1} ${centers[r - 1][childIndex]}H${mid}V${centers[r][j]}H${x2}` })
      }))
    }
  }

  const headers = Array.from({ length: cols }, (_, c) => ({ x: colX(c), label: rounds[!sym || c <= R - 1 ? c : 2 * (R - 1) - c].label }))
  return { width: colX(cols - 1) + colW, height: top + rows * slotH, cards, links, headers, symmetric: sym, firstRoundCenters: centers[0] || [] }
}

// Khung hẹp hơn mức này (điện thoại) thì dùng 1 nhánh trái → phải; màn rộng luôn 2 nhánh, thiếu chỗ thì cuộn ngang
export const SYMMETRIC_MIN_BOX = 720

// ---------- Vòng tròn ----------
// Gom trận theo lượt (BE ghi "Vòng tròn - Lượt 2" / "Bảng A - Lượt 2" trong roundName)
export function roundRobinLegs(matches) {
  const legs = new Map()
  for (const match of [...matches].sort((x, y) => x.order - y.order)) {
    const leg = Number(/Lượt\s*(\d+)/i.exec(match.roundName || '')?.[1]) || 1
    legs.set(leg, [...(legs.get(leg) || []), match])
  }
  return [...legs.entries()].sort((x, y) => x[0] - y[0]).map(([leg, items]) => {
    const dates = [...new Set(items.map((match) => shortDate(match.time)).filter(Boolean))]
    return { leg, date: dates.length > 1 ? `${dates[0]}–${dates[dates.length - 1]}` : dates[0] || '', matches: items }
  })
}

// Mã trận vòng tròn: "Trận k" (1 bảng) hoặc "A3" (vòng bảng), đánh số theo thứ tự BE trong bảng
export function roundRobinCodes(matches, groupName = '') {
  const sorted = [...matches].sort((x, y) => x.order - y.order)
  return new Map(sorted.map((match, i) => [match.id, groupName ? `${groupName}${i + 1}` : `Trận ${i + 1}`]))
}

// ---------- Bảng xếp hạng ----------
// Luật điểm theo môn (như BE): thắng 3 với bóng đá, 2 với bóng rổ, 1 với môn khác; hòa 1 (chỉ bóng đá).
// Bóng đá / bóng rổ tính theo bàn / điểm nên có BT, BB; môn tính theo ván thì HS là hiệu số ván.
const fold = (text) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase()
export function sportRule(sportName) {
  const name = fold(sportName)
  if (/bong da|futsal|football|soccer/.test(name)) return { winPoints: 3, draws: true, goals: true, unit: 'bàn' }
  if (/bong ro|basketball/.test(name)) return { winPoints: 2, draws: false, goals: true, unit: 'điểm' }
  return { winPoints: 1, draws: false, goals: false, unit: 'ván' }
}

// Đội đang nằm trong nhóm đi tiếp theo bảng xếp hạng hiện tại: ưu tiên nhất bảng, rồi nhì bảng tốt nhất… (như BE)
export function qualifiedNames(standings, groupCount) {
  const target = qualifierCount(groupCount)
  const groups = standings.map((group) => group.rows || [])
  const picked = []
  for (let pos = 0; picked.length < target && groups.some((rows) => rows.length > pos); pos++) {
    const candidates = groups.filter((rows) => rows.length > pos).map((rows) => rows[pos])
      .sort((x, y) => y.points - x.points || y.diff - x.diff || y.scored - x.scored)
    picked.push(...candidates.slice(0, target - picked.length))
  }
  return new Set(picked.map((row) => row.name))
}
