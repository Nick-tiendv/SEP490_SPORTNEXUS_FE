import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

// Tự kiểm tra biên bản bốc thăm (src/components/tournament/drawVerify.js): dựng biên bản giống cách BE tạo
// (commitment = SHA256(secret), RANDOM xếp tăng dần theo SHA256(secret:competitorKey), đổi chỗ theo swaps).
const { verifyDraw, applySwaps } = await import(pathToFileURL(resolve('src/components/tournament/drawVerify.js')).href)
const sha = (text) => createHash('sha256').update(text).digest('hex')

const makeDraw = () => {
  const secret = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90'
  const competitors = ['Đội Sao Mai', 'Đội Bình Minh', 'Đội Hoàng Hôn', 'Đội Trăng Non'].map((name, index) => ({ name, competitorKey: `00000000-0000-0000-0000-00000000000${index + 1}` }))
  const order = competitors
    .map((c) => ({ ...c, hash: sha(`${secret}:${c.competitorKey}`) }))
    .sort((a, b) => (a.hash < b.hash ? -1 : a.hash > b.hash ? 1 : 0))
    .map((c, index) => ({ ...c, position: index + 1 }))
  const swaps = [{ positionA: 2, nameA: order[1].name, positionB: 3, nameB: order[2].name }]
  return { commitment: sha(secret), secret, drawn: true, result: { seeding: 'RANDOM', format: 'Knockout', order, swaps, unavoidable: [], finalOrder: applySwaps(order, swaps) } }
}

test('biên bản đúng thì mọi bước đều khớp', async () => {
  const result = await verifyDraw(makeDraw())
  assert.deepEqual(result, { secretOk: true, hashesOk: true, orderOk: true, finalOk: true, ok: true })
})

test('đổi chuỗi bí mật sau khi bốc thì không khớp mã công bố', async () => {
  const draw = makeDraw()
  draw.secret = draw.secret.replace('a1', 'ff')
  const result = await verifyDraw(draw)
  assert.equal(result.secretOk, false)
  assert.equal(result.ok, false)
})

test('đổi thứ tự bốc ngẫu nhiên thì bị phát hiện', async () => {
  const draw = makeDraw()
  ;[draw.result.order[0], draw.result.order[1]] = [draw.result.order[1], draw.result.order[0]]
  const result = await verifyDraw(draw)
  assert.equal(result.orderOk, false)
})

test('thứ tự cuối không khớp các lượt đổi chỗ thì bị phát hiện', async () => {
  const draw = makeDraw()
  draw.result.finalOrder = [...draw.result.finalOrder].reverse()
  const result = await verifyDraw(draw)
  assert.equal(result.finalOk, false)
})

test('xếp theo Elo không bắt thứ tự tăng dần theo mã', async () => {
  const draw = makeDraw()
  draw.result.seeding = 'ELO'
  ;[draw.result.order[0], draw.result.order[1]] = [draw.result.order[1], draw.result.order[0]]
  draw.result.finalOrder = applySwaps(draw.result.order, draw.result.swaps)
  const result = await verifyDraw(draw)
  assert.equal(result.orderOk, true)
  assert.equal(result.ok, true)
})
