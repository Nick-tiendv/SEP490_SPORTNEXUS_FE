import { useSyncExternalStore } from 'react'
import { getRules, subscribeRules } from '../utils/systemRules.js'

// Quy tắc hệ thống đang áp dụng; component vẽ lại khi Admin đổi và web tải được giá trị mới.
export function useRules() {
  return useSyncExternalStore(subscribeRules, getRules, getRules)
}
