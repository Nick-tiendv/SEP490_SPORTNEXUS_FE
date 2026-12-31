import { useState } from 'react'
import { isTetSeason } from './tetSeason.js'

const STORAGE_KEY = 'sportnexus_tet_flowers'

const readForce = () => {
  try { return new URLSearchParams(window.location.search).get('hoaTet') } catch { return null }
}

const readSettings = () => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const defaults = { on: !reducedMotion, type: 'cahai', density: 'vua' }
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}
    return {
      on: typeof saved.on === 'boolean' ? saved.on : defaults.on,
      type: ['dao', 'mai', 'cahai'].includes(saved.type) ? saved.type : defaults.type,
      density: ['it', 'vua', 'nhieu'].includes(saved.density) ? saved.density : defaults.density,
    }
  } catch {
    return defaults
  }
}

// Gọi một lần ở layout của mỗi khu (Player, Chủ sân, Admin), truyền xuống TetFlowers (lớp hoa) và TetFlowersButton (nút trên thanh trên)
export function useTetFlowers() {
  const [inSeason] = useState(() => isTetSeason(new Date(), readForce()))
  const [settings, setSettings] = useState(readSettings)
  const update = (patch) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { /* localStorage bị chặn: chỉ nhớ tới khi tải lại trang */ }
  }
  return { inSeason, settings, update }
}
