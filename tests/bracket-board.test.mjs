import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { groupsRaw, knockoutRaw } from './fixtures/bracket-samples.mjs'

// Sơ đồ thi đấu dùng chung (src/components/tournament): loại trực tiếp 4 / 8 / 16 đội, vòng tròn 4 / 6 đội, 2 bảng × 4 đội.
let server, model, toBracket, BracketBoard
test.before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] }, logLevel: 'silent' })
  model = await server.ssrLoadModule('/src/components/tournament/bracketModel.js')
  ;({ toBracket } = await server.ssrLoadModule('/src/api/admin/tournamentApi.js'))
  ;({ default: BracketBoard } = await server.ssrLoadModule('/src/components/tournament/BracketBoard.jsx'))
})
test.after(() => server?.close())

const render = (props) => renderToStaticMarkup(createElement(BracketBoard, props))
const count = (html, text) => html.split(text).length - 1

test('loại trực tiếp 4 / 8 / 16 đội: 2 nhánh đối xứng, chung kết ở giữa, số đường nối đúng', () => {
  for (const [n, cols, codes] of [[4, 3, ['BK1', 'BK2', 'CK']], [8, 5, ['TK1', 'TK4', 'BK2', 'CK']], [16, 7, ['V16-1', 'V16-8', 'TK4', 'CK']]]) {
    const rounds = toBracket(knockoutRaw(n))
    const layout = model.knockoutLayout(rounds, { colW: 200 })
    assert.equal(layout.symmetric, true)
    assert.equal(layout.headers.length, cols, `${n} đội: ${cols} cột`)
    assert.equal(layout.links.length, n - 2, `${n} đội: mỗi trận (trừ chung kết) có 1 đường nối lên vòng sau`)
    for (const code of codes) assert.ok(layout.cards.some((card) => card.code === code), `${n} đội có thẻ ${code}`)
    const final = layout.cards.find((card) => card.isFinal)
    assert.equal(final.x, ((cols - 1) / 2) * (200 + model.GAP), 'chung kết ở cột giữa')
    const semis = layout.cards.filter((card) => card.code.startsWith('BK'))
    assert.equal(semis[0].y, semis[1].y, 'hai bán kết cùng hàng')
    assert.equal(semis[0].y, final.y, 'chung kết căn giữa theo 2 bán kết')
    assert.ok(semis[0].x < final.x && semis[1].x > final.x, 'bán kết 1 bên trái, bán kết 2 bên phải')
  }
})

test('loại trực tiếp: đường nối căn giữa thẻ, ô trống hiện "Thắng TK…", khung hẹp chuyển 1 nhánh', () => {
  const rounds = toBracket(knockoutRaw(8))
  const layout = model.knockoutLayout(rounds, { colW: 200 })
  const tk1 = layout.cards.find((card) => card.code === 'TK1')
  const bk1 = layout.cards.find((card) => card.code === 'BK1')
  const link = layout.links.find((item) => item.from.id === tk1.match.id)
  assert.equal(link.d, `M${tk1.x + 200} ${tk1.y + model.CARD_H / 2}H${tk1.x + 200 + model.GAP / 2}V${bk1.y + model.CARD_H / 2}H${bk1.x}`)
  assert.deepEqual(bk1.placeholder, { a: 'Thắng TK1', b: 'Thắng TK2' })
  // Nhánh phải: đường nối đi từ cạnh trái thẻ sang trái
  const tk4 = layout.cards.find((card) => card.code === 'TK4')
  assert.ok(layout.links.find((item) => item.from.id === tk4.match.id).d.startsWith(`M${tk4.x} `))
  const linear = model.knockoutLayout(rounds, { colW: 200, symmetric: false })
  assert.equal(linear.headers.length, 3)
  assert.ok(model.SYMMETRIC_MIN_BOX > 430, 'điện thoại dùng 1 nhánh')
})

test('loại trực tiếp: trạng thái Sắp đấu / Đang đấu / Kết thúc, vô địch khi chung kết có kết quả', () => {
  const html = render({ rounds: toBracket(knockoutRaw(8, { finished: [4, 5], live: [6] })) })
  assert.ok(html.includes('Kết thúc') && html.includes('Đang đấu') && html.includes('Sắp đấu'))
  assert.match(html, /Vô địch: \?/)
  assert.match(html, /Thắng TK3/, 'bán kết 2 chưa có đội')
  assert.match(html, /snx-bk-side is-win/)
  assert.match(html, /snx-bk-side is-lose/)
  assert.match(html, /is-final/)
  assert.equal(count(html, '<path '), 6)
  const done = render({ rounds: toBracket(knockoutRaw(4, { finished: [1, 2, 3] })) })
  assert.match(done, /Vô địch: Đội 1/)
})

test('thẻ trận: luân lưu, xử thắng, miễn đấu và trạng thái theo giờ', () => {
  const ab = { a: { name: 'A' }, b: { name: 'B' }, status: 'SCHEDULED' }
  assert.equal(model.matchState({ ...ab, liveState: 'READY', time: '2020-01-01T08:00:00Z' }), 'due')
  assert.equal(model.matchState({ ...ab, liveState: 'READY', time: '2099-01-01T08:00:00Z' }), 'upcoming')
  assert.equal(model.matchState({ ...ab, liveState: 'CALLED', time: '2099-01-01T08:00:00Z' }), 'called')
  assert.equal(model.matchState({ ...ab, liveState: 'IN_PLAY', time: '2020-01-01T08:00:00Z' }), 'live')
  assert.equal(model.matchState({ ...ab, status: 'PENDING_CONFIRM', liveState: 'IN_PLAY' }), 'confirming')
  // Tới giờ nhưng BE không báo liveState: không đoán là đang đấu
  assert.equal(model.matchState({ ...ab, time: '2020-01-01T08:00:00Z' }), 'upcoming')
  assert.equal(model.matchState({ a: { name: 'A' }, b: { name: '' }, isBye: true, winnerName: 'A', status: 'FINISHED' }), 'bye')
  const score = model.scoreOf({ sets: [{ set: 1, a: 1, b: 1 }, { set: 99, a: 4, b: 3 }] })
  assert.deepEqual(score, { a: [1], b: [1], tiebreak: { a: 4, b: 3 } })
  const [match] = toBracket([{ id: 'x', matchIndex: 1, stage: 'KNOCKOUT', roundName: 'Chung kết', status: 'FINISHED', resultType: 'WALKOVER', p1: 'A', p2: 'B', winner: 'A', scores: [] }])[0].matches
  const html = render({ rounds: [{ label: 'Chung kết', stage: 'KNOCKOUT', matches: [match] }], cardProps: () => ({ onClick: () => {} }) })
  assert.match(html, /Xử thắng/)
  assert.match(html, /role="button"/)
})

test('vòng tròn 4 và 6 đội: chia lượt, bảng xếp hạng theo môn', () => {
  for (const [n, legs, matches] of [[4, 3, 6], [6, 5, 15]]) {
    const { raw, standings } = groupsRaw(1, n, { finishedLegs: 1, liveLeg: 2 })
    const rounds = toBracket(raw)
    assert.equal(model.splitBracket(rounds).kind, 'roundRobin')
    const byLeg = model.roundRobinLegs(model.splitBracket(rounds).groups[0].matches)
    assert.equal(byLeg.length, legs)
    assert.equal(byLeg.flatMap((leg) => leg.matches).length, matches)
    const html = render({ rounds, standings, sportName: 'Bóng đá' })
    assert.equal(count(html, '<h4>Lượt '), legs)
    assert.match(html, /Lượt 1 · \d\d\/01/)
    assert.match(html, /<th>BT<\/th><th>BB<\/th>/)
    assert.match(html, /Trận 1/)
    assert.ok(html.includes('Kết thúc') && html.includes('Đang đấu') && html.includes('Sắp đấu'))
  }
  const { raw, standings } = groupsRaw(1, 4, { finishedLegs: 1, football: false })
  const badminton = render({ rounds: toBracket(raw), standings, sportName: 'Cầu lông' })
  assert.doesNotMatch(badminton, /<th>BT<\/th>/, 'môn tính ván: không có BT / BB')
  assert.doesNotMatch(badminton, /<th>H<\/th>/, 'môn không có hòa')
  assert.match(badminton, /thắng 1, thua 0/)
})

test('2 bảng × 4 đội: bảng nối sang khung hạt giống khi vòng bảng chưa xong, nhánh thật khi đã sinh', () => {
  const { raw, standings } = groupsRaw(2, 4, { finishedLegs: 2, liveLeg: 3 })
  const rounds = toBracket(raw)
  assert.equal(model.splitBracket(rounds).kind, 'groupKnockout')
  assert.deepEqual([...model.qualifiedNames(standings, 2)].sort(), [standings[0].rows[0].name, standings[0].rows[1].name, standings[1].rows[0].name, standings[1].rows[1].name].sort())
  const html = render({ rounds, standings, sportName: 'Bóng đá' })
  assert.match(html, /BẢNG A/)
  assert.match(html, /BẢNG B/)
  assert.match(html, /Hạt giống 1/)
  assert.match(html, /Hạt giống 4/)
  assert.match(html, /Thắng BK1/)
  assert.equal(count(html, 'class="is-in"'), 4 + 4, '4 đội đi tiếp, tô xanh ở cả khung bảng và bảng xếp hạng')
  assert.match(html, /Bảng xếp hạng bảng B/)
  // Vòng bảng xong, BE sinh bán kết: dùng đội thật, đội đi tiếp = đội trong vòng loại trực tiếp
  const ko = knockoutRaw(4, { names: ['Đội A1', 'Đội B1', 'Đội B2', 'Đội A2'] })
  const after = render({ rounds: toBracket([...raw, ...ko]), standings, sportName: 'Bóng đá' })
  assert.doesNotMatch(after, /Hạt giống/)
  assert.match(after, /BK1 · /)
})

test('% thắng theo Elo: dòng nhỏ trên thẻ trận chưa đá, thanh % ẩn khi không có prediction, nhãn Lật kèo', async () => {
  const { default: WinChanceBar } = await server.ssrLoadModule('/src/components/tournament/WinChanceBar.jsx')
  const prediction = { participant1Elo: 1200, participant1RatedMatches: 12, participant1WinPercent: 76, participant2Elo: 1000, participant2RatedMatches: 3, participant2WinPercent: 24, isLowConfidence: true }
  const [match] = toBracket([{ id: 'x', matchIndex: 1, stage: 'KNOCKOUT', roundName: 'Chung kết', status: 'SCHEDULED', liveState: 'READY', startTime: '2099-01-01T08:00:00Z', p1: 'A', p2: 'B', scores: [], prediction }])[0].matches
  const card = render({ rounds: [{ label: 'Chung kết', stage: 'KNOCKOUT', matches: [match] }] })
  assert.match(card, /76% – 24%/)
  const bar = (props) => renderToStaticMarkup(createElement(WinChanceBar, props))
  assert.equal(bar({ prediction: null }), '')
  assert.match(bar({ prediction }), /chưa đủ 10 trận/)
  assert.match(bar({ prediction, winner: 'b' }), /Lật kèo/)
  assert.doesNotMatch(bar({ prediction, winner: 'a' }), /Lật kèo/)
})
