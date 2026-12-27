import axios from 'axios'

let tokenReader = () => null
let unauthorizedHandler = () => {}
let mockSessionReader = () => false
// Gọi khi BE trả 403 (vd chưa làm khảo sát): (status, message, requestConfig). Đăng ký ở utils/surveyGate.js.
let forbiddenHandler = () => {}
export function setForbiddenHandler(handler) {
  forbiddenHandler = typeof handler === 'function' ? handler : () => {}
}
export function configureAuthentication(readToken, onUnauthorized, readMockSession = () => false) {
  tokenReader = readToken
  unauthorizedHandler = onUnauthorized
  mockSessionReader = readMockSession
  return () => { tokenReader = () => null; unauthorizedHandler = () => {}; mockSessionReader = () => false }
}

// Có ký tự tiếng Việt có dấu → câu thông báo BE viết cho người dùng.
const VIETNAMESE_TEXT = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i

export function normalizeApiError(error) {
  if (error?.isNormalized) return error
  const status = error?.response?.status || 0
  const body = error?.response?.data
  const fallbacks = {
    400: 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.',
    401: 'Thông tin đăng nhập không hợp lệ hoặc phiên đã hết hạn.',
    403: 'Bạn không có quyền thực hiện thao tác này.',
    404: 'Không tìm thấy API yêu cầu.',
    409: 'Dữ liệu vừa thay đổi, vui lòng tải lại.',
    413: 'Tệp tải lên vượt quá dung lượng cho phép (tối đa 5MB).',
    415: 'Định dạng dữ liệu hoặc tệp tải lên không được hỗ trợ.',
    429: 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.',
  }

  let message = null
  // 4xx và 503: message là thông báo nghiệp vụ của BE → giữ nguyên văn.
  // 5xx khác: chỉ hiện khi là câu tiếng Việt BE tự trả (vd "Tải logo lên thất bại, vui lòng thử lại sau."),
  // không hiện nội dung exception tiếng Anh.
  const isBusinessMessage = status < 500 || status === 503 || VIETNAMESE_TEXT.test(body?.message || '')
  if (typeof body?.message === 'string' && body.message.length <= 300 && isBusinessMessage) {
    message = body.message
  } else if (body?.errors && typeof body.errors === 'object') {
    const errorList = Object.entries(body.errors)
      .map(([key, errs]) => `${key}: ${Array.isArray(errs) ? errs.join(', ') : errs}`)
      .join(' | ')
    if (errorList) {
      message = `${body.title || 'Lỗi dữ liệu'}: ${errorList}`
    }
  } else if (typeof body?.title === 'string' && body.title.length <= 300) {
    message = body.title
  }

  if (!message) {
    message =
      error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT'
        ? 'Yêu cầu quá thời gian chờ. Vui lòng thử lại.'
        : status >= 500
        ? 'Máy chủ gặp lỗi. Vui lòng thử lại sau.'
        : fallbacks[status] || 'Không thể kết nối đến máy chủ. Vui lòng thử lại.'
  }

  return Object.assign(new Error(message), {
    status,
    isNormalized: true,
    data: body,
    errors: body?.errors,
    // Mã lỗi nghiệp vụ của BE (ONBOARDING_REQUIRED | RATING_REQUIRED | TEAM_SPORT_REQUIRED) và thông tin kèm theo
    errorCode: body?.errorCode || null,
    errorDetail: body?.errorDetail || null,
  })
}

// Chỉ ghi log API khi chạy dev, và không in body của các request chứa mật khẩu / token.
const LOG_API = import.meta.env?.DEV === true
const SENSITIVE_URL = /\/auth\/(login|register|register-admin|change-password|reset-password|set-password|refresh-token|google|facebook)/i
const safeBody = (url, data) => (SENSITIVE_URL.test(url || '') ? '[ẩn dữ liệu nhạy cảm]' : data)

const rawBaseURL = import.meta.env.VITE_API_BASE_URL || 'https://sep490-sportnexus-be.onrender.com'
const normalizedBaseURL = rawBaseURL.replace(/\/api\/?$/, '')

const apiClient = axios.create({
  baseURL: normalizedBaseURL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})
apiClient.interceptors.request.use(config => {
  if (!config.skipAuth && mockSessionReader()) {
    config.headers.delete('Authorization')
    throw Object.assign(new Error('DEV MODE: Phiên mock chỉ dùng để xem giao diện. API được bảo vệ cần đăng nhập bằng JWT thật.'), { isNormalized: true, code: 'MOCK_AUTH_BLOCKED' })
  }
  if (!config.baseURL) throw Object.assign(new Error('Chưa cấu hình địa chỉ API.'), { isNormalized: true })
  const token = config.skipAuth ? null : tokenReader()


  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  else config.headers.delete('Authorization')
  // FormData: bỏ Content-Type JSON mặc định. Nếu giữ, axios 1.x chuyển FormData thành chuỗi JSON
  // (BE trả 415). Để trống thì trình duyệt tự đặt multipart/form-data kèm boundary.
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) config.headers.setContentType(false)

  // Khi gửi FormData (multipart/form-data), phải xóa Content-Type 'application/json' mặc định
  // để Axios không serialize FormData thành chuỗi JSON {"file":{}} gây lỗi 415 từ backend.
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.headers.delete('Content-Type')
  }

  if (LOG_API) console.log(`%c[API Request] ${config.method?.toUpperCase()} ${config.url}`, 'color: #0284C7; font-weight: bold;', safeBody(config.url, config.data || config.params || ''))
  return config
})
apiClient.interceptors.response.use(response => {
  if (LOG_API) console.log(`%c[API Response ${response.status}] ${response.config.url}`, 'color: #16A34A; font-weight: bold;', safeBody(response.config.url, response.data))
  return response
}, error => {
  if (LOG_API) console.error(`%c[API Error ${error.response?.status || 'Network'}] ${error.config?.url}`, 'color: #DC2626; font-weight: bold;', error.response?.data || error.message)
  if (error.response?.status === 401 && !error.config?.skipAuth) unauthorizedHandler()
  const normalized = normalizeApiError(error)
  // 403 do chưa làm khảo sát người chơi / khảo sát toàn diện môn, hoặc lỗi có errorCode (vd đội chưa khai môn) → mở đúng màn
  if (normalized.status === 403 || normalized.errorCode) {
    try { forbiddenHandler(normalized.status, error.response?.data?.message, error.config, error.response?.data) } catch { /* không chặn luồng lỗi */ }
  }
  return Promise.reject(normalized)
})
export default apiClient
