// Dữ liệu mẫu đúng dạng GET /tournaments/{id}/bracket và /standings của BE, chỉ dùng cho test sơ đồ thi đấu.
// Có đủ 3 trạng thái: trận đã xong (finished), đang đấu (liveState IN_PLAY, chưa có kết quả) và sắp đấu (giờ ở tương lai).

// day: số ngày tính từ 31/12 (day = 9 → 09/01), có thể sang tháng sau
const at = (year, day, hour) => new Date(Date.UTC(year, 0, day, hour - 7)).toISOString()
const PAST = (day, hour) => at(2026, day, hour)
const FUTURE = (day, hour) => at(2099, day, hour)

function seedOrder(size) {
  let order = [1]
  while (order.length < size) {
    const total = order.length * 2
    order = order.flatMap((seed) => [seed, total + 1 - seed])
  }
  return order
}
const knockoutName = (index) => {
  const players = 2 ** (Math.floor(Math.log2(index)) + 1)
  return players === 2 ? 'Chung kết' : players === 4 ? 'Bán kết' : players === 8 ? 'Tứ kết' : `Vòng 1/${players / 2}`
}
const sets = (football) => (football ? [{ setNumber: 1, scoreP1: 2, scoreP2: 1 }] : [{ setNumber: 1, scoreP1: 21, scoreP2: 15 }, { setNumber: 2, scoreP1: 21, scoreP2: 18 }])

/**
 * Nhánh loại trực tiếp n đội (n là lũy thừa 2). finished: matchIndex đã có kết quả (đội trên thắng),
 * live: matchIndex đang đấu. Trận còn lại sắp đấu. Người thắng được đẩy lên trận cha như BE.
 */
export function knockoutRaw(n, { finished = [], live = [], names, football = false } = {}) {
  const teams = names || Array.from({ length: n }, (_, i) => `Đội ${i + 1}`)
  const order = seedOrder(n)
  const matches = {}
  for (let i = 1; i < n; i++) {
    const depth = Math.floor(Math.log2(i))
    matches[i] = {
      id: `k${n}-${i}`, matchIndex: i, stage: 'KNOCKOUT', groupName: null, resultType: 'NORMAL', roundName: knockoutName(i), status: 'PENDING',
      startTime: (finished.includes(i) || live.includes(i) ? PAST : FUTURE)(10 + depth, 8 + (i % 2) * 2), courtName: `Sân ${1 + (i % 2)}`,
      p1: 'TBD', p2: 'TBD', winner: null, scores: [],
    }
  }
  for (let j = 0; j < n / 2; j++) {
    const match = matches[n / 2 + j]
    match.p1 = teams[order[2 * j] - 1]
    match.p2 = teams[order[2 * j + 1] - 1]
    match.status = 'SCHEDULED'
  }
  // Trận đang đá: BE vẫn để SCHEDULED, báo bằng liveState
  for (const i of live) if (matches[i]) matches[i].liveState = 'IN_PLAY'
  for (let i = n - 1; i >= 1; i--) {
    const match = matches[i]
    if (!finished.includes(i) || match.p1 === 'TBD' || match.p2 === 'TBD') continue
    Object.assign(match, { status: 'FINISHED', winner: match.p1, scores: sets(football) })
    if (i > 1) {
      const parent = matches[Math.floor(i / 2)]
      parent[i % 2 === 0 ? 'p1' : 'p2'] = match.p1
      if (parent.p1 !== 'TBD' && parent.p2 !== 'TBD') parent.status = 'SCHEDULED'
    }
  }
  return Object.values(matches)
}

/**
 * Vòng bảng (vòng tròn trong từng bảng, xếp lịch kiểu circle method như BE).
 * finishedLegs: số lượt đầu đã đá xong (đội đứng trước thắng), liveLeg: lượt đang đá.
 * Trả { raw, standings } với standings tính theo luật điểm (thắng winPoints).
 */
export function groupsRaw(groupCount, perGroup, { finishedLegs = 0, liveLeg = 0, football = true } = {}) {
  const raw = []
  const standings = []
  let seq = 0
  for (let g = 0; g < groupCount; g++) {
    const group = String.fromCharCode(65 + g)
    const teams = Array.from({ length: perGroup }, (_, i) => (groupCount === 1 ? `Đội ${i + 1}` : `Đội ${group}${i + 1}`))
    const stats = new Map(teams.map((name) => [name, { name, played: 0, won: 0, drawn: 0, lost: 0, points: 0, diff: 0, scored: 0 }]))
    const ring = [...teams]
    if (ring.length % 2) ring.push(null)
    for (let leg = 0; leg < ring.length - 1; leg++) {
      for (let i = 0; i < ring.length / 2; i++) {
        const a = ring[i], b = ring[ring.length - 1 - i]
        if (!a || !b) continue
        const done = leg < finishedLegs
        const live = leg + 1 === liveLeg
        raw.push({
          id: `g${group}-${seq}`, matchIndex: 1000 + seq++, stage: 'GROUP', groupName: group, resultType: 'NORMAL',
          roundName: groupCount === 1 ? `Vòng tròn - Lượt ${leg + 1}` : `Bảng ${group} - Lượt ${leg + 1}`,
          status: done ? 'FINISHED' : 'SCHEDULED', startTime: (done || live ? PAST : FUTURE)(9 + leg * 7, 8 + i * 2), courtName: `Sân ${1 + (i % 2)}`,
          p1: a, p2: b, winner: done ? a : null, scores: done ? sets(football) : [],
          ...(live ? { liveState: 'IN_PLAY' } : {}),
        })
        if (done) {
          const [win, lose] = [stats.get(a), stats.get(b)]
          const [ga, gb] = football ? [2, 1] : [2, 0]
          win.played++; win.won++; win.points += football ? 3 : 1; win.diff += ga - gb; win.scored += football ? ga : 42
          lose.played++; lose.lost++; lose.diff += gb - ga; lose.scored += football ? gb : 33
        }
      }
      ring.splice(1, 0, ring.pop())
    }
    const rows = [...stats.values()].sort((x, y) => y.points - x.points || y.diff - x.diff || y.scored - x.scored)
      .map((row, i) => ({ rank: i + 1, participantId: `${group}-${row.name}`, ...row }))
    standings.push({ group, rows })
  }
  return { raw, standings }
}
