// aiChatConfig.js — Cấu hình màn chat do Admin đặt (GET /api/v1/ai/config): lời chào, câu gợi ý, bật / tắt trợ lý.
// Dùng chung cho khung chat nổi và trang /ai-chat; tải lại mỗi lần mở chat để thấy ngay thay đổi của Admin.
import { useEffect, useSyncExternalStore } from 'react'
import { getAiConfig } from '../../../api/player/aiApi.js'

// status: idle | loading | ready | error; config chỉ có khi đã tải được
let snapshot = { status: 'idle', config: null }
const listeners = new Set()
const emit = (next) => {
  snapshot = next
  listeners.forEach((listener) => listener())
}

export const getAiChatConfig = () => snapshot
const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

let pending = null
export function loadAiChatConfig() {
  if (pending) return pending
  if (!snapshot.config) emit({ status: 'loading', config: null })
  pending = getAiConfig()
    .then((config) => emit({ status: 'ready', config }))
    // Lỗi thì không đoán: không có lời chào / câu gợi ý, ô chat vẫn mở (BE tự báo lỗi khi gửi)
    .catch(() => { if (!snapshot.config) emit({ status: 'error', config: null }) })
    .finally(() => { pending = null })
  return pending
}

// active: khung chat đang mở thì tải (lại) cấu hình
export function useAiChatConfig(active = true) {
  const state = useSyncExternalStore(subscribe, getAiChatConfig, getAiChatConfig)
  useEffect(() => {
    if (active) loadAiChatConfig()
  }, [active])
  return state
}

// Trợ lý bị Admin tắt (hoặc server chưa cấu hình AI): khóa ô chat ngay khi mở, lịch sử cũ vẫn xem được
export const AI_OFF_TEXT = 'Trợ lý AI đang tạm tắt. Bạn vẫn xem được lịch sử trò chuyện.'
export const isAiOff = (state) => state.config?.enabled === false
