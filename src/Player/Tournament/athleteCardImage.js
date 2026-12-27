// Vẽ thẻ thành tích lên canvas rồi xuất PNG (BE chỉ trả dữ liệu). Chia sẻ ảnh thay vì link vì web chạy phía trình duyệt,
// link dán lên mạng xã hội không có ảnh xem trước. Không vẽ ảnh đại diện: ảnh khác tên miền làm canvas không xuất được.

const W = 1080
const H = 1350

const wrap = (ctx, text, maxWidth) => {
  const words = String(text || '').split(/\s+/)
  const lines = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > maxWidth && line) { lines.push(line); line = word } else line = next
  }
  if (line) lines.push(line)
  return lines
}

// card: AthleteCardResponse. Trả Blob PNG
export async function drawAthleteCard(card) {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const font = getComputedStyle(document.body).fontFamily || 'sans-serif'
  if (document.fonts?.ready) await document.fonts.ready

  const gold = card.rank === 1
  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, gold ? '#78350f' : '#0f172a')
  bg.addColorStop(1, gold ? '#b45309' : '#1e3a8a')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  ctx.font = `600 34px ${font}`
  ctx.fillText('SportNexus · Thẻ thành tích', 80, 120)

  ctx.fillStyle = '#ffffff'
  ctx.font = `700 46px ${font}`
  let y = 200
  for (const line of wrap(ctx, card.tournamentName, W - 160).slice(0, 2)) { ctx.fillText(line, 80, y); y += 58 }

  // Vòng tròn chữ cái đầu thay ảnh đại diện
  const initial = (card.fullName || '?').trim().split(/\s+/).slice(-1)[0]?.[0]?.toUpperCase() || '?'
  ctx.beginPath()
  ctx.arc(W / 2, 430, 110, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.15)'
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.font = `700 110px ${font}`
  ctx.textAlign = 'center'
  ctx.fillText(initial, W / 2, 470)

  ctx.font = `700 60px ${font}`
  ctx.fillText(card.fullName || '', W / 2, 620)
  if (card.teamName) {
    ctx.font = `500 36px ${font}`
    ctx.fillStyle = 'rgba(255,255,255,0.8)'
    ctx.fillText(card.teamName, W / 2, 672)
  }

  ctx.fillStyle = gold ? '#fde68a' : '#93c5fd'
  ctx.font = `800 84px ${font}`
  ctx.fillText(card.achievement || `${card.played} trận đã đấu`, W / 2, 800)

  // Thắng / hòa / thua
  const stats = [['Thắng', card.won], ['Hòa', card.drawn], ['Thua', card.lost]]
  stats.forEach(([label, value], index) => {
    const x = W / 2 + (index - 1) * 280
    ctx.fillStyle = '#ffffff'
    ctx.font = `800 96px ${font}`
    ctx.fillText(String(value ?? 0), x, 960)
    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.font = `600 34px ${font}`
    ctx.fillText(label, x, 1010)
  })

  ctx.fillStyle = '#ffffff'
  ctx.font = `600 40px ${font}`
  const elo = card.eloPending ? 'Elo đang chờ tính'
    : card.eloBefore != null && card.eloAfter != null ? `Elo ${card.eloBefore} → ${card.eloAfter} (${card.eloAfter - card.eloBefore >= 0 ? '+' : ''}${card.eloAfter - card.eloBefore})` : ''
  if (elo) ctx.fillText(elo, W / 2, 1120)
  if (card.bestUpset) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)'
    ctx.font = `500 32px ${font}`
    ctx.fillText(`Trận thắng ấn tượng nhất: ${card.bestUpset.opponentName || 'đối thủ'}${card.bestUpset.opponentEloGap ? ` (Elo hơn ${card.bestUpset.opponentEloGap})` : ''}`, W / 2, 1180, W - 160)
  }

  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.font = `500 28px ${font}`
  ctx.fillText('sportnexus', W / 2, H - 70)

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Không tạo được ảnh.'))), 'image/png'))
}
