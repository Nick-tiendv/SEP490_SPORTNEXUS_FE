import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'vite'

// Đánh giá sân theo lượt chơi: GET /api/v1/facility-reviews/eligibility?bookingId= | lfgCardId= | tournamentId=
// trả { canReview, reason, existingReviewId }; POST /api/v1/facility-reviews gửi đúng 1 trong 3 id, không gửi facilityId.
test('đánh giá sân theo lượt chơi: eligibility, body tạo đánh giá, dòng lượt chơi, hạn sửa', async (t) => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: 'silent',
  })
  t.after(() => server.close())

  const [reviewApi, clientMod, utils] = await Promise.all([
    server.ssrLoadModule('/src/api/player/reviewApi.js'),
    server.ssrLoadModule('/src/api/apiClient.js'),
    server.ssrLoadModule('/src/utils/facilityReview.js'),
  ])
  const prevAdapter = clientMod.default.defaults.adapter
  t.after(() => { clientMod.default.defaults.adapter = prevAdapter })

  let reply
  const calls = []
  clientMod.default.defaults.adapter = async (config) => {
    calls.push(config)
    if (reply instanceof Error) throw reply
    return { status: 200, data: { statusCode: 200, message: 'Success', data: reply }, headers: {}, config }
  }

  // Eligibility: query đúng 1 id
  reply = { canReview: true, reason: null, existingReviewId: null }
  assert.deepEqual(await reviewApi.checkFacilityReviewEligibility({ bookingId: 'bk-1' }), { isEligible: true, message: '', existingReviewId: null })
  assert.equal(calls.at(-1).url, '/api/v1/facility-reviews/eligibility')
  assert.deepEqual(calls.at(-1).params, { bookingId: 'bk-1' })

  reply = { canReview: false, reason: 'Bạn đã đánh giá lượt chơi này', existingReviewId: 'rv-1' }
  const reviewed = await reviewApi.checkFacilityReviewEligibility({ lfgCardId: 'lfg-1' })
  assert.equal(reviewed.isEligible, false)
  assert.equal(reviewed.message, 'Bạn đã đánh giá lượt chơi này')
  assert.equal(reviewed.existingReviewId, 'rv-1')
  assert.deepEqual(calls.at(-1).params, { lfgCardId: 'lfg-1' })

  // Không có id nào: không gọi API
  const before = calls.length
  assert.equal((await reviewApi.checkFacilityReviewEligibility({})).isEligible, false)
  assert.equal(calls.length, before)

  // Lỗi: không tự cho phép
  const err = new Error('Network Error')
  err.response = { status: 500, data: { statusCode: 500, message: 'Lỗi hệ thống' } }
  reply = err
  const failed = await reviewApi.checkFacilityReviewEligibility({ tournamentId: 'tn-1' })
  assert.equal(failed.isEligible, false)
  assert.ok(failed.message)

  // Tạo đánh giá: chỉ 1 id, không có facilityId
  reply = { id: 'rv-2' }
  await reviewApi.createFacilityReview({ bookingId: 'bk-1', facilityId: 'fac-1', rating: 5, comment: ' Sân đẹp ' })
  assert.deepEqual(JSON.parse(calls.at(-1).data), { bookingId: 'bk-1', rating: 5, comment: 'Sân đẹp' })
  await assert.rejects(() => reviewApi.createFacilityReview({ facilityId: 'fac-1', rating: 5 }))

  // Dòng lượt chơi: không hiện "null" với đánh giá cũ
  assert.equal(utils.reviewPlayLine({ courtName: null, playedAt: null, tournamentName: null }), '')
  assert.equal(utils.reviewPlayLine({ tournamentName: 'Giải Tennis Tây Hồ', courtName: null }), 'Giải Tennis Tây Hồ')
  assert.equal(utils.reviewPlayLine({ courtName: 'Sân 2', playedAt: '2026-12-05T12:00:00Z' }), 'Sân 2 · 19:00 05/12')
  assert.equal(utils.reviewPlayLine({ courtName: 'Sân 2', playedAt: null }), 'Sân 2')

  // Sửa 1 lần trong 48 giờ: editableUntil = null khi đã sửa
  const now = Date.parse('2026-12-09T00:00:00Z')
  assert.equal(utils.canEditReview({ editableUntil: '2026-12-10T00:00:00Z' }, now), true)
  assert.equal(utils.canEditReview({ editableUntil: '2026-12-08T00:00:00Z' }, now), false)
  assert.equal(utils.canEditReview({ editableUntil: null }, now), false)
})
