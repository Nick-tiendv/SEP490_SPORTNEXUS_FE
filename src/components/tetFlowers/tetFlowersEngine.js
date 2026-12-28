// Vẽ hoa đào, hoa mai rơi lên một canvas phủ màn hình. Không dùng thư viện, không phụ thuộc React.
const COLORS = {
  dao: { petal: '#f7a8c0', deep: '#e8678f', core: '#b32656', dot: '#ffe08a' },
  mai: { petal: '#ffd23e', deep: '#efa500', core: '#b65a10', dot: '#fff3c4' },
}
// area: px² màn hình cho mỗi bông; max: trần số bông trên màn hình lớn
const DENSITY = { it: { area: 34000, max: 36 }, vua: { area: 17000, max: 76 }, nhieu: { area: 8500, max: 140 } }
const SPRITE = 96

const random = (a, b) => a + Math.random() * (b - a)

function drawPetal(c, color, round) {
  const g = c.createLinearGradient(0, 0, 0, -40)
  g.addColorStop(0, color.deep)
  g.addColorStop(0.55, color.petal)
  c.beginPath()
  c.moveTo(0, 0)
  if (round) {
    c.bezierCurveTo(-24, -10, -20, -40, 0, -40)
    c.bezierCurveTo(20, -40, 24, -10, 0, 0)
  } else {
    // Cánh đào có khía ở đầu
    c.bezierCurveTo(-22, -10, -22, -36, -6, -41)
    c.lineTo(0, -35)
    c.lineTo(6, -41)
    c.bezierCurveTo(22, -36, 22, -10, 0, 0)
  }
  c.fillStyle = g
  c.fill()
  c.strokeStyle = color.deep
  c.globalAlpha = 0.55
  c.lineWidth = 1.5
  c.stroke()
  c.globalAlpha = 1
}

// Vẽ sẵn mỗi kiểu một lần, lúc chạy chỉ dán hình nên nhẹ máy
function makeSprite(type, whole) {
  const sprite = document.createElement('canvas')
  sprite.width = SPRITE
  sprite.height = SPRITE
  const c = sprite.getContext('2d')
  const color = COLORS[type]
  c.translate(SPRITE / 2, SPRITE / 2)
  if (!whole) {
    c.translate(0, 20)
    drawPetal(c, color, type === 'mai')
    return sprite
  }
  for (let i = 0; i < 5; i++) {
    c.save()
    c.rotate(i * Math.PI * 0.4)
    drawPetal(c, color, type === 'mai')
    c.restore()
  }
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 + 0.3
    const r = i % 2 ? 15 : 11
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    c.strokeStyle = color.core
    c.lineWidth = 1.4
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(x, y)
    c.stroke()
    c.fillStyle = color.dot
    c.beginPath()
    c.arc(x, y, 2.4, 0, 7)
    c.fill()
  }
  c.fillStyle = color.core
  c.beginPath()
  c.arc(0, 0, 4, 0, 7)
  c.fill()
  return sprite
}

// Bắt đầu cho hoa rơi, trả về hàm dừng và dọn dẹp. type: 'dao' | 'mai' | 'cahai'; density: 'it' | 'vua' | 'nhieu'
export function startTetFlowers(canvas, { type, density }) {
  const ctx = canvas.getContext('2d')
  const types = type === 'cahai' ? ['dao', 'mai'] : [type]
  const sprites = Object.fromEntries(types.map((t) => [t, { petal: makeSprite(t, false), whole: makeSprite(t, true) }]))
  let width = 0
  let height = 0
  let items = []
  let frame = 0
  let last = 0
  let clock = 0

  const create = (anywhere) => {
    const near = Math.random() // 0 ở xa (nhỏ, chậm, mờ), 1 ở gần
    const whole = Math.random() < 0.3
    return {
      sprite: sprites[types[Math.floor(Math.random() * types.length)]][whole ? 'whole' : 'petal'],
      whole,
      x: random(-40, width + 40),
      y: anywhere ? random(-40, height) : random(-120, -30),
      size: (whole ? 22 : 24) + near * 16,
      speed: 22 + near * 34,
      alpha: 0.6 + near * 0.4,
      sway: random(10, 34),
      swaySpeed: random(0.5, 1.2),
      phase: random(0, 6.3),
      angle: random(0, 6.3),
      spin: random(-0.9, 0.9),
      flip: random(0, 6.3),
      flipSpeed: whole ? random(0.3, 0.7) : random(0.9, 2),
    }
  }

  const draw = () => {
    ctx.clearRect(0, 0, width, height)
    for (const p of items) {
      const tilt = Math.abs(Math.cos(p.flip))
      ctx.save()
      ctx.globalAlpha = p.alpha
      ctx.translate(p.x + Math.sin(p.phase) * p.sway, p.y)
      ctx.rotate(p.angle + Math.sin(p.phase) * 0.35)
      ctx.scale(1, p.whole ? 0.7 + 0.3 * tilt : 0.25 + 0.75 * tilt)
      ctx.drawImage(p.sprite, -p.size / 2, -p.size / 2, p.size, p.size)
      ctx.restore()
    }
  }

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    width = window.innerWidth
    height = window.innerHeight
    canvas.width = width * ratio
    canvas.height = height * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    const { area, max } = DENSITY[density]
    const count = Math.max(10, Math.min(max, Math.round((width * height) / area)))
    while (items.length < count) items.push(create(true))
    items.length = count
    draw()
  }

  const step = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    clock += dt
    const wind = 9 + 13 * Math.sin(clock * 0.23) + 7 * Math.sin(clock * 0.61) // gió đổi chiều chậm
    items.forEach((p, i) => {
      p.y += p.speed * dt
      p.x += wind * dt * (p.speed / 40)
      p.phase += p.swaySpeed * dt
      p.angle += p.spin * dt
      p.flip += p.flipSpeed * dt
      if (p.y > height + 40) items[i] = create(false)
      else if (p.x > width + 80) p.x = -70
      else if (p.x < -80) p.x = width + 70
    })
    draw()
    frame = requestAnimationFrame(step)
  }

  // Ẩn tab thì ngừng vẽ, quay lại thì rơi tiếp
  const onVisibility = () => {
    cancelAnimationFrame(frame)
    if (document.hidden) return
    last = performance.now()
    frame = requestAnimationFrame(step)
  }

  resize()
  onVisibility()
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', onVisibility)
  return () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', resize)
    document.removeEventListener('visibilitychange', onVisibility)
  }
}
