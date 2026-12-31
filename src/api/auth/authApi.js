import apiClient, { normalizeApiError } from '../apiClient.js'

function validateResponse(body) {
  if (!body || !Number.isInteger(body.statusCode) || !('data' in body)) {
    throw Object.assign(new Error('Phản hồi máy chủ không hợp lệ.'), { isNormalized: true })
  }
  if (body.statusCode < 200 || body.statusCode >= 300) {
    throw normalizeApiError({ response: { status: body.statusCode, data: body } })
  }
  return body
}
// RegisterRequest: username, password, fullName, phone, email (+ role: Player | Owner)
// Xác thực SĐT: firebaseIdToken (Firebase Phone Auth, SMS thật) hoặc otpCode (luồng send-otp cũ của BE).
const registrationPayload = ({ username, password, fullName, phone, email, role, otpCode, firebaseIdToken, sports }) => ({
  username, password, fullName, phone, email,
  ...(role ? { role } : {}),
  ...(firebaseIdToken ? { firebaseIdToken } : otpCode ? { otpCode } : {}),
  ...(Array.isArray(sports) && sports.length ? { sports } : {}),
})
export async function registerUser(payload) {
  return validateResponse((await apiClient.post('/api/auth/register', registrationPayload(payload), { skipAuth: true })).data)
}
export async function loginUser({ username, password }) {
  const response = await apiClient.post('/api/auth/login', { username, password }, { skipAuth: true })
  const body = validateResponse(response.data)
  if (response.status !== 200 || body.statusCode !== 200) {
    throw Object.assign(new Error('Phản hồi đăng nhập không hợp lệ.'), { isNormalized: true })
  }
  if (typeof body.data?.token !== 'string' || !body.data.token.trim() || typeof body.data?.role !== 'string' || !body.data.role.trim()) {
    throw Object.assign(new Error('Phản hồi đăng nhập thiếu token hoặc vai trò.'), { isNormalized: true })
  }
  return body.data
}
// Management-only API: never expose this operation in public registration UI.
export async function registerAdmin(payload) {
  return validateResponse((await apiClient.post('/api/auth/register-admin', registrationPayload(payload))).data)
}

// POST /api/auth/refresh-token: đổi refreshToken lấy token mới (LoginResponse: token, refreshToken, role...)
export async function refreshAccessToken(refreshToken) {
  const body = validateResponse((await apiClient.post('/api/auth/refresh-token', { refreshToken }, { skipAuth: true })).data)
  if (typeof body.data?.token !== 'string' || !body.data.token) throw Object.assign(new Error('Không làm mới được phiên đăng nhập.'), { isNormalized: true })
  return body.data
}

// GET /api/v1/master-data/sports (công khai): danh mục môn cho form đăng ký
export async function getPublicSports() {
  const body = (await apiClient.get('/api/v1/master-data/sports', { skipAuth: true })).data
  const list = body?.data?.items ?? body?.data ?? body
  return (Array.isArray(list) ? list : []).map((sport) => ({
    id: String(sport.id), name: sport.name || '', rulesDescription: sport.rulesDescription || '',
    // Loại môn và số người mỗi đội (Admin cấu hình): TEAM | RACKET | INDIVIDUAL; allowedTeamSizes null = không quy định
    sportType: String(sport.sportType || '').toUpperCase(),
    isTeamSport: Boolean(sport.isTeamSport),
    allowedTeamSizes: Array.isArray(sport.allowedTeamSizes) ? sport.allowedTeamSizes.map(Number) : null,
  }))
}

// ---------- Kiểm tra SĐT đã có tài khoản chưa: GET /api/auth/check-phone?phone= → { exists } ----------
// Không cần đăng nhập, BE giới hạn 20 lần / phút / IP. SĐT sai định dạng → 400.
export async function checkPhone(phone) {
  const body = validateResponse((await apiClient.get('/api/auth/check-phone', { params: { phone }, skipAuth: true })).data)
  return Boolean(body.data?.exists)
}

// ---------- OTP số điện thoại: POST /api/auth/send-otp, /api/auth/verify-otp (type: REGISTER | FORGOT_PASSWORD) ----------
// send-otp trả { phone, type, expiresInSeconds, resendInSeconds, devOtp } (devOtp chỉ có ở môi trường dev của BE)

// Thời gian chờ trước khi được gửi lại mã: resendInSeconds BE trả (Admin chỉnh OtpResendSeconds).
// Gửi qua Firebase (không qua BE) hoặc BE cũ chưa trả trường này thì dùng mặc định của BE (60 giây).
export const OTP_RESEND_DEFAULT_SECONDS = 60
export const resendSecondsOf = (data) => {
  const seconds = Math.round(Number(data?.resendInSeconds))
  return Number.isFinite(seconds) && seconds > 0 ? seconds : OTP_RESEND_DEFAULT_SECONDS
}
export async function sendOtp(phone, type = 'REGISTER') {
  return validateResponse((await apiClient.post('/api/auth/send-otp', { phone, type }, { skipAuth: true })).data).data
}
export async function verifyOtp({ phone, otpCode, type = 'REGISTER' }) {
  return validateResponse((await apiClient.post('/api/auth/verify-otp', { phone, otpCode, type }, { skipAuth: true })).data)
}

// ---------- Quên mật khẩu: forgot-password → nhập OTP → reset-password ----------
// ForgotPasswordRequest: identifier (số điện thoại đã đăng ký). BE gửi mã OTP tới số này.
export async function forgotPassword(identifier) {
  return validateResponse((await apiClient.post('/api/auth/forgot-password', { identifier }, { skipAuth: true })).data)
}
// ResetPasswordRequest: phone, otpCode | firebaseIdToken, newPassword, confirmPassword. BE kiểm tra mã / token trong bước này.
export async function resetPassword({ phone, otpCode, firebaseIdToken, newPassword, confirmPassword }) {
  const proof = firebaseIdToken ? { firebaseIdToken } : { otpCode }
  return validateResponse((await apiClient.post('/api/auth/reset-password', { phone, ...proof, newPassword, confirmPassword }, { skipAuth: true })).data)
}

// ---------- Đăng nhập mạng xã hội: POST /api/auth/google | /api/auth/facebook ----------
// SocialLoginRequest: token (Google idToken | Facebook accessToken), role (Player | Owner, chỉ dùng khi tạo tài khoản mới)
// LoginResponse như đăng nhập thường + isNewUser, needsPhone (chưa có SĐT), hasPassword.
// Chưa có tài khoản liên kết: BE trả needsConfirmation = true, token = null (kèm fullName, email, avatarUrl)
// -> hỏi người dùng rồi gọi lại với cùng token + confirmCreate = true.
export async function socialLogin(provider, token, role, { confirmCreate = false } = {}) {
  const payload = { token, ...(role ? { role } : {}), ...(confirmCreate ? { confirmCreate: true } : {}) }
  const response = await apiClient.post(`/api/auth/${provider}`, payload, { skipAuth: true })
  const body = validateResponse(response.data)
  // Kiểm tra needsConfirmation trước token: lúc này chưa đăng nhập, không lưu gì.
  if (body.data?.needsConfirmation) return body.data
  if (typeof body.data?.token !== 'string' || !body.data.token.trim() || typeof body.data?.role !== 'string') {
    throw Object.assign(new Error('Phản hồi đăng nhập thiếu token hoặc vai trò.'), { isNormalized: true })
  }
  return body.data
}
