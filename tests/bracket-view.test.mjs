import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const match = (id, winner = '') => ({ id, a: { name: 'A' }, b: { name: 'B' }, winnerName: winner })
const knockout = [
  { label: 'Tứ kết', stage: 'KNOCKOUT', matches: [match('q1', 'A'), match('q2'), match('q3', 'B'), match('q4')] },
  { label: 'Bán kết', stage: 'KNOCKOUT', matches: [match('s1'), match('s2')] },
  { label: 'Chung kết', stage: 'KNOCKOUT', matches: [match('f1')] },
]

test('sơ đồ cây: trận vòng sau nằm giữa 2 trận vòng trước, mỗi trận vòng trước có 1 đường nối', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] }, logLevel: 'silent' })
  try {
    const { default: BracketView } = await server.ssrLoadModule('/src/CourtOwner/Tournament/BracketView.jsx')
    const html = renderToStaticMarkup(createElement(BracketView, { rounds: knockout, renderMatch: (m) => m.id }))
    const paths = html.match(/<path /g) || []
    assert.equal(paths.length, 6, '4 tứ kết + 2 bán kết nối lên vòng sau')
    // Tứ kết 1 có người thắng → nhánh tô xanh; tứ kết 2 chưa có → xám
    assert.match(html, /stroke="#16A34A"/)
    assert.match(html, /stroke="#CBD5E1"/)
    // Bán kết 1 nằm giữa tứ kết 1 và 2: tâm tứ kết = 88, 216 → bán kết 152 (top = 152 - 56 = 96)
    assert.match(html, /left:276px;top:96px/)
    // Vòng bảng: không vẽ đường nối
    const group = renderToStaticMarkup(createElement(BracketView, { rounds: [{ label: 'Bảng A', stage: 'GROUP', matches: [match('g1'), match('g2')] }], renderMatch: (m) => m.id }))
    assert.equal((group.match(/<path /g) || []).length, 0)
  } finally {
    await server.close()
  }
})
