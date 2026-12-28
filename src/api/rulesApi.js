import apiClient from './apiClient.js'

/**
 * Quy tắc hệ thống công khai do Admin cấu hình (không cần đăng nhập)
 * GET /api/v1/master-data/rules
 * @returns {Promise<Record<string, number>>} vd { BookingMaxSlotsPerOrder: 24, LfgLockMinutes: 2880, ... }
 */
export async function getPublicRules() {
  const response = await apiClient.get('/api/v1/master-data/rules', { skipAuth: true })
  return response.data?.data || {}
}
