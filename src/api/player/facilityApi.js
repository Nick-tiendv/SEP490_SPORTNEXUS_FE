import apiClient, { normalizeApiError } from '../apiClient.js'
import { withLegacyAddress } from '../../utils/vnAddress.js'

export const FACILITIES_ENDPOINT = '/api/v1/facilities'

// Cơ sở bị Admin khóa (isLocked), chủ sân bị khóa (isOwnerLocked) hoặc tạm ngưng do khiếu nại (isSuspended):
// không hiện ở danh sách đặt sân / tạo kèo / gợi ý
const isBookableFacility = (facility) =>
  facility?.isLocked !== true && facility?.isOwnerLocked !== true && facility?.isSuspended !== true

// /facilities/search không trả các cờ trên: lấy id cơ sở bị chặn từ GET /facilities (nhớ 60 giây)
const BLOCKED_IDS_TTL_MS = 60 * 1000
let blockedIdsCache = { at: 0, promise: null }
function getBlockedFacilityIds() {
  if (!blockedIdsCache.promise || Date.now() - blockedIdsCache.at > BLOCKED_IDS_TTL_MS) {
    const promise = apiClient
      .get(FACILITIES_ENDPOINT, { skipAuth: true })
      .then((response) => {
        const list = response.data?.data ?? response.data
        return new Set((Array.isArray(list) ? list : []).filter((f) => !isBookableFacility(f)).map((f) => String(f.id)))
      })
      .catch((error) => {
        // Lỗi thì không nhớ để lần sau thử lại; vẫn trả kết quả tìm kiếm
        blockedIdsCache = { at: 0, promise: null }
        console.warn('[facilityApi] Không lấy được danh sách cơ sở bị khóa:', error)
        return new Set()
      })
    blockedIdsCache = { at: Date.now(), promise }
  }
  return blockedIdsCache.promise
}

/**
 * Lấy danh sách toàn bộ cơ sở thể thao từ Backend API /api/v1/facilities
 * @returns {Promise<Array>} Danh sách cơ sở thể thao
 */
export async function getFacilities() {
  try {
    const response = await apiClient.get(FACILITIES_ENDPOINT, { skipAuth: true })
    const body = response.data
    if (body?.statusCode === 200 && Array.isArray(body?.data)) {
      return body.data.filter(isBookableFacility).map(withLegacyAddress)
    }
    if (Array.isArray(body)) {
      return body.filter(isBookableFacility).map(withLegacyAddress)
    }
    return []
  } catch (error) {
    console.warn('[facilityApi] Không thể kết nối API /api/v1/facilities:', error)
    throw normalizeApiError(error)
  }
}

/**
 * Lấy chi tiết một cơ sở thể thao theo ID
 * @param {string} facilityId - UUID của cơ sở
 * @returns {Promise<Object>} Chi tiết cơ sở thể thao
 */
export async function getFacilityById(facilityId) {
  if (!facilityId) return null
  try {
    const response = await apiClient.get(`${FACILITIES_ENDPOINT}/${facilityId}`, { skipAuth: true })
    const body = response.data
    if (body?.statusCode === 200 && body?.data) {
      return withLegacyAddress(body.data)
    }
    return withLegacyAddress(body)
  } catch (error) {
    console.warn(`[facilityApi] Không thể tải chi tiết cơ sở ${facilityId}:`, error)
    throw normalizeApiError(error)
  }
}

/**
 * Ánh xạ tên môn thể thao tiếng Việt sang key môn trong hệ thống
 */
export function categoryToSportKey(cat = '') {
  const norm = String(cat).toLowerCase()
  if (!norm.trim()) return null
  if (norm.includes('cầu lông') || norm.includes('badminton')) return 'badminton'
  if (norm.includes('pickleball')) return 'pickleball'
  if (norm.includes('bóng đá') || norm.includes('football') || norm.includes('soccer')) return 'football'
  if (norm.includes('bóng rổ') || norm.includes('basketball')) return 'basketball'
  if (norm.includes('bóng bàn') || norm.includes('table tennis')) return 'table_tennis'
  if (norm.includes('tennis') || norm.includes('quần vợt')) return 'tennis'
  if (norm.includes('bóng chuyền') || norm.includes('volleyball')) return 'volleyball'
  // Môn khác (vd Admin vừa thêm): khóa theo tên bỏ dấu, cùng cách đặt khóa của danh mục môn (setSportCatalog)
  return norm.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').trim().replace(/\s+/g, '_')
}

/**
 * Chuẩn hóa khóa khu vực (phường/xã hoặc tỉnh/thành) từ chuỗi địa chỉ — không hardcode danh sách quận TP.HCM
 */
export function detectDistrictFromAddress(loc = '') {
  const parts = String(loc || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
  if (parts.length < 2) return ''
  const rawArea = parts.length >= 3 ? parts[parts.length - 2] : parts[0]
  return rawArea
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

const parseCoordOrNull = (val) => {
  if (val === null || val === undefined || val === '') return null
  const num = Number(val)
  return Number.isFinite(num) ? num : null
}

/**
 * Chuyển đổi Facility từ backend API thành đối tượng Court tương thích với giao diện Player
 */
export function transformFacilityToCourt(fac) {
  if (!fac) return null

  const thumbnail =
    fac.thumbnailUrl ||
    fac.imageItems?.find((img) => img.isThumbnail)?.url ||
    fac.images?.[0] ||
    '/sports-bg.jpg'

  const rawImages = Array.isArray(fac.images)
    ? fac.images
    : typeof fac.images === 'string'
    ? fac.images.split(/\s+/).filter(Boolean)
    : [thumbnail]

  // Trích xuất danh sách môn thể thao tại cơ sở này
  const childCourts = Array.isArray(fac.courts) ? fac.courts : []
  const sports = Array.from(new Set(childCourts.map((c) => categoryToSportKey(c.categoryName)).filter(Boolean)))
  // Cơ sở chưa có sân con / sân chưa gắn môn: để trống, không đoán môn
  const primarySport = sports[0] || null

  // Tìm mức giá sàn thấp nhất từ các sân con đang ACTIVE
  const activeCourts = childCourts.filter((c) => c.status === 'ACTIVE')
  const validPrices = activeCourts.map((c) => Number(c.defaultPrice)).filter((p) => !isNaN(p) && p > 0)
  const firstChildPrice = Number(childCourts[0]?.defaultPrice)
  const rawMinPrice = Number(fac.minPrice)
  const minPrice =
    validPrices.length > 0
      ? Math.min(...validPrices)
      : firstChildPrice > 0
      ? firstChildPrice
      : rawMinPrice > 0
      ? rawMinPrice
      : 0

  const streetPart = fac.address?.split(',')?.[0]?.trim() || fac.name
  const districtKey = fac.district
    ? detectDistrictFromAddress(`, ${fac.district}, ${fac.province || ''}`)
    : detectDistrictFromAddress(fac.address)

  const openStr = fac.openTime ? fac.openTime.slice(0, 5) : ''
  const closeStr = fac.closeTime ? fac.closeTime.slice(0, 5) : ''
  const openHours = openStr && closeStr ? `${openStr} - ${closeStr}` : ''

  const amenitiesList = Array.isArray(fac.amenities) ? fac.amenities : []
  const amenitiesSummary = amenitiesList.map((a) => a.name).filter(Boolean).slice(0, 3).join(' • ')
  const lat = parseCoordOrNull(fac.latitude ?? fac.lat)
  const lng = parseCoordOrNull(fac.longitude ?? fac.lng)
  const rawDistanceKm = fac.distanceKm ?? fac.distance_km
  const distanceKm =
    rawDistanceKm !== null && rawDistanceKm !== undefined && rawDistanceKm !== '' && Number.isFinite(Number(rawDistanceKm))
      ? Number(rawDistanceKm)
      : null

  return {
    id: fac.id,
    facilityId: fac.id,
    ownerId: fac.ownerId,
    name: fac.name,
    street: streetPart,
    address: fac.address,
    mapQuery: fac.address,
    district: districtKey,
    // Tỉnh / phường gốc từ BE (có thể trống): dùng để gợi ý khu vực ở trang tìm sân
    provinceName: fac.province || '',
    districtName: fac.district || '',
    lat,
    lng,
    latitude: lat,
    longitude: lng,
    distanceKm,
    rating: fac.averageRating > 0 ? Number(fac.averageRating) : null,
    reviewCount: Number(fac.reviewCount) || 0,
    price: minPrice,
    courtCount: fac.courtCount ?? childCourts.length ?? 0,
    image: thumbnail,
    images: rawImages.length ? rawImages : [thumbnail],
    imageItems: Array.isArray(fac.imageItems) ? fac.imageItems : [],
    amenities: amenitiesList,
    courts: childCourts,
    sports,
    sport: primarySport,
    subCourt: childCourts[0]?.name || '',
    subCourtDesc: [openHours, amenitiesSummary].filter(Boolean).join(' • '),
    description: fac.description,
    phone: fac.phone,
    openTime: openStr,
    closeTime: closeStr,
    status: fac.status || 'ACTIVE',
    approvalStatus: fac.approvalStatus || 'APPROVED',
    isFromApi: true,
    overrides: {},
    rawFacility: fac,
  }
}

/**
 * Tìm kiếm cơ sở thể thao
 * GET /api/v1/facilities/search
 * @param {Object} [params]
 * @param {string} [params.Keyword] - Từ khóa tìm kiếm
 * @param {number} [params.Lat] - Vĩ độ
 * @param {number} [params.Lng] - Kinh độ
 * @param {number} [params.RadiusKm] - Bán kính km
 * @param {string} [params.CategoryId] - Môn thể thao (Category UUID)
 * @param {string[]} [params.AmenityIds] - Danh sách tiện ích
 * @param {string} [params.Province] - Tỉnh / Thành phố
 * @param {string} [params.District] - Quận / Huyện
 * @param {number} [params.MinPrice] - Giá tối thiểu
 * @param {number} [params.MaxPrice] - Giá tối đa
 * @param {number} [params.MinRating] - Đánh giá tối thiểu
 * @param {string} [params.SortBy] - Sắp xếp ('distance', 'rating', 'price_asc', 'price_desc')
 * @param {number} [params.Page=1] - Trang
 * @param {number} [params.PageSize=20] - Kích thước trang
 * @returns {Promise<{ items: Array, totalItems: number, page: number, pageSize: number }>}
 */
// GET /api/v1/master-data/amenities: danh mục tiện ích (dùng cho bộ lọc tìm sân)
export async function getAmenityOptions() {
  const body = (await apiClient.get('/api/v1/master-data/amenities', { skipAuth: true })).data
  const list = body?.data ?? body
  return (Array.isArray(list) ? list : []).map((a) => ({ id: String(a.id), name: a.name || '', iconCode: a.iconCode || '' }))
}

export async function searchFacilities(params = {}) {
  try {
    const cleanParams = {}
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'all') {
        cleanParams[key] = val
      }
    })
    const [response, blockedIds] = await Promise.all([
      apiClient.get(`${FACILITIES_ENDPOINT}/search`, { params: cleanParams, skipAuth: true }),
      getBlockedFacilityIds(),
    ])
    const isShown = (f) => isBookableFacility(f) && !blockedIds.has(String(f?.id))
    const body = response.data
    const data = body?.data || body?.result || body
    if (data && Array.isArray(data.items)) {
      const items = data.items.filter(isShown)
      const hidden = data.items.length - items.length
      return { ...data, items: items.map(withLegacyAddress), totalItems: Math.max(0, (Number(data.totalItems) || data.items.length) - hidden) }
    }
    if (Array.isArray(data)) {
      const items = data.filter(isShown)
      return { items: items.map(withLegacyAddress), totalItems: items.length, page: 1, pageSize: items.length }
    }
    return { items: [], totalItems: 0, page: 1, pageSize: 20 }
  } catch (error) {
    console.warn('[facilityApi] Lỗi khi tìm kiếm cơ sở:', error)
    throw normalizeApiError(error)
  }
}

/**
 * Lấy danh sách địa điểm/khu vực có sân (tỉnh thành, quận huyện)
 * GET /api/v1/facilities/locations
 * @returns {Promise<Array>} Danh sách địa điểm
 */
export async function getFacilityLocations() {
  try {
    const response = await apiClient.get(`${FACILITIES_ENDPOINT}/locations`, { skipAuth: true })
    const body = response.data
    const data = body?.data || body?.result || body
    if (Array.isArray(data)) return data
    return []
  } catch (error) {
    console.warn('[facilityApi] Lỗi khi lấy danh sách địa điểm:', error)
    return []
  }
}

/**
 * Lấy danh sách đánh giá của cơ sở thể thao
 * GET /api/v1/facilities/{facilityId}/reviews
 * @param {string} facilityId - UUID của cơ sở
 * @param {Object} [params]
 * @param {number} [params.rating] - Lọc theo số sao
 * @param {number} [params.page=1]
 * @param {number} [params.pageSize=10]
 * @returns {Promise<{ items: Array, totalItems: number, averageRating?: number, totalReviews?: number }>}
 */
export async function getFacilityReviews(facilityId, params = {}) {
  if (!facilityId) return { items: [], totalItems: 0 }
  try {
    const response = await apiClient.get(`${FACILITIES_ENDPOINT}/${facilityId}/reviews`, {
      params,
      skipAuth: true,
    })
    const body = response.data
    const data = body?.data || body?.result || body
    if (data && Array.isArray(data.items)) return data
    if (Array.isArray(data)) return { items: data, totalItems: data.length }
    return { items: [], totalItems: 0 }
  } catch (error) {
    console.warn(`[facilityApi] Lỗi khi lấy đánh giá cơ sở ${facilityId}:`, error)
    return { items: [], totalItems: 0 }
  }
}

/**
 * Lấy chi tiết sân con trong cơ sở thể thao
 * GET /api/v1/facilities/{facilityId}/courts/{courtId}
 * @param {string} facilityId - UUID cơ sở
 * @param {string} courtId - UUID sân con
 * @returns {Promise<Object>}
 */
export async function getFacilityCourtById(facilityId, courtId) {
  if (!facilityId || !courtId) return null
  try {
    const response = await apiClient.get(`${FACILITIES_ENDPOINT}/${facilityId}/courts/${courtId}`, {
      skipAuth: true,
    })
    const body = response.data
    return body?.data || body?.result || body
  } catch (error) {
    console.warn(`[facilityApi] Lỗi lấy chi tiết sân con ${courtId}:`, error)
    throw normalizeApiError(error)
  }
}

export default {
  getFacilities,
  getFacilityById,
  searchFacilities,
  getFacilityLocations,
  getFacilityReviews,
  getFacilityCourtById,
  transformFacilityToCourt,
  categoryToSportKey,
  detectDistrictFromAddress,
}

