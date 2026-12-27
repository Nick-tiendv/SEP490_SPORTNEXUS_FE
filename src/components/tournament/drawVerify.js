// Tự kiểm tra biên bản bốc thăm ngay trên trình duyệt (docs BE FE_LUONG_GIAI_DAU_MOI_DOT_2_5.md mục 5):
// 1. SHA256(secret) phải bằng commitment đã công bố trước khi bốc.
// 2. RANDOM: thứ tự order phải tăng dần theo SHA256(secret + ":" + competitorKey) (ELO / MANUAL chỉ dùng mã này khi bằng điểm).
// 3. Đổi chỗ lần lượt theo swaps phải ra đúng finalOrder.
// crypto.subtle chỉ có trên HTTPS hoặc localhost.

export const SEEDING_LABEL = { RANDOM: 'Ngẫu nhiên', ELO: 'Theo Elo', MANUAL: 'Xếp tay' }

export const canVerify = () => typeof globalThis.crypto?.subtle?.digest === 'function'

export async function sha256(text) {
  const bytes = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// Thứ tự cuối = order sau khi đổi chỗ theo swaps (vị trí tính từ 1)
export function applySwaps(order, swaps = []) {
  const names = order.map((entry) => entry.name)
  for (const swap of swaps) {
    const a = swap.positionA - 1
    const b = swap.positionB - 1
    if (names[a] === undefined || names[b] === undefined) return null
    ;[names[a], names[b]] = [names[b], names[a]]
  }
  return names
}

export async function verifyDraw(draw) {
  const result = draw.result
  const secretOk = (await sha256(draw.secret)) === String(draw.commitment).toLowerCase()
  const hashes = await Promise.all(result.order.map((entry) => sha256(`${draw.secret}:${entry.competitorKey}`)))
  // Mã của từng người phải khớp mã ghi trong biên bản
  const hashesOk = result.order.every((entry, index) => !entry.hash || String(entry.hash).toLowerCase() === hashes[index])
  const sorted = hashes.every((hash, index) => index === 0 || hashes[index - 1] <= hash)
  const orderOk = String(result.seeding).toUpperCase() !== 'RANDOM' || sorted
  const swapped = applySwaps(result.order, result.swaps)
  const finalOk = !!swapped && swapped.length === (result.finalOrder || []).length && swapped.every((name, index) => name === result.finalOrder[index])
  return { secretOk, hashesOk, orderOk, finalOk, ok: secretOk && hashesOk && orderOk && finalOk }
}
