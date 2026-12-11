import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './auth-pages.css'

import { toast } from 'sonner'
import { checkPhone, registerUser, sendOtp } from '../api/auth/authApi.js'
import SocialLoginButtons from './SocialLoginButtons.jsx'
import { clearPhoneVerification, confirmPhoneCode, isFirebasePhoneEnabled, sendPhoneCode } from './firebasePhone.js'

// Vai trò đăng ký công khai: chỉ Player / Owner (Admin không đăng ký qua form này)
const ROLE_OPTIONS = [
  { value: 'player', label: 'Người chơi (Player)', hint: 'Đặt sân nhanh, tìm bạn ghép trận giao lưu & tham gia giải đấu.' },
  { value: 'court_owner', label: 'Chủ sân (Court Owner)', hint: 'Quản lý cụm sân, biểu phí, lịch đặt sân & doanh thu.' },
]

const PHONE_RE = /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/
const OTP_COOLDOWN_SECONDS = 60
const PHONE_TAKEN_MESSAGE = 'Số điện thoại này đã được sử dụng. Vui lòng đăng nhập hoặc dùng "Quên mật khẩu".'
// Thứ tự kiểm tra các ô; nút "Tạo tài khoản" chỉ bật khi tất cả đều hợp lệ.
// Lọc ký tự đặc biệt khi rời ô / lúc gửi, không lọc lúc gõ: bộ gõ tiếng Việt (Unikey, EVKey) chèn ký tự ẩn
// rồi xóa lùi để bỏ dấu, lọc ngay sẽ làm bộ gõ xóa nhầm chữ ("Nguyễn" thành "Ngẫn").
const cleanName = (value) => value.replace(/[^\p{L}\p{M}\s]/gu, '')
const cleanAddress = (value) => value.replace(/[^\p{L}\p{M}\p{N}\s,./-]/gu, '')

const FIELDS = ['username', 'fullName', 'phone', 'otp', 'email', 'password', 'confirmPassword', 'terms']

// Cùng luật với BE (AccountRules): tên đăng nhập 3-30 ký tự, họ tên tối đa 100, SĐT Việt Nam 10 số, email tối đa 254, mật khẩu 6-64
function validateField(name, v) {
  const required = 'Vui lòng điền thông tin này.'
  switch (name) {
    case 'username':
      if (!v.username.trim()) return required
      if (!/^[a-zA-Z0-9._]{3,30}$/.test(v.username.trim())) return 'Tên đăng nhập phải từ 3-30 ký tự, viết liền không dấu, chỉ gồm chữ, số, dấu chấm (.) hoặc gạch dưới (_).'
      return ''
    case 'fullName': {
      const value = v.fullName.trim()
      if (!value) return required
      if (value.length < 2 || value.length > 100) return 'Họ và tên phải từ 2 đến 100 ký tự.'
      return ''
    }
    case 'phone':
      if (!v.phone.trim()) return required
      if (!PHONE_RE.test(v.phone.trim())) return 'Số điện thoại không đúng định dạng Việt Nam (10 chữ số, ví dụ: 0912345678).'
      return ''
    case 'otp':
      if (!v.otpSent) return 'Vui lòng bấm "Gửi mã OTP" để xác thực số điện thoại.'
      if (!v.otpCode) return 'Vui lòng nhập mã OTP đã gửi tới số điện thoại.'
      if (!/^\d{6}$/.test(v.otpCode)) return 'Mã OTP gồm 6 chữ số.'
      return ''
    case 'email': {
      const value = v.email.trim()
      if (!value) return required
      if (value.length > 254 || !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value)) return 'Email không hợp lệ (ví dụ: ten@gmail.com).'
      return ''
    }
    case 'password':
      if (!v.password.trim()) return 'Vui lòng nhập mật khẩu.'
      if (v.password.length < 6 || v.password.length > 64) return 'Mật khẩu phải từ 6 đến 64 ký tự.'
      return ''
    case 'confirmPassword':
      if (!v.confirmPassword) return 'Vui lòng nhập lại mật khẩu.'
      if (v.password !== v.confirmPassword) return 'Mật khẩu xác nhận không khớp.'
      return ''
    case 'terms':
      return v.terms ? '' : 'Vui lòng đồng ý với điều khoản dịch vụ.'
    default:
      return ''
  }
}

function Register() {
  const [role, setRole] = useState('player') // 'player' | 'court_owner'
  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  // Xác thực SĐT bắt buộc. Firebase (khi có cấu hình): SMS thật, gửi firebaseIdToken khi đăng ký.
  // Luồng cũ: send-otp (REGISTER) rồi gửi kèm otpCode; không gọi verify-otp trước vì BE sẽ đánh dấu mã đã dùng.
  const [otpCode, setOtpCode] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otpBusy, setOtpBusy] = useState(false)
  const [otpCooldown, setOtpCooldown] = useState(0) // số giây còn lại trước khi được gửi lại OTP
  const [loading, setLoading] = useState(false)
  // Ô đã rời (blur) thì mới hiện lỗi; sau đó lỗi cập nhật theo từng lần gõ.
  const [touched, setTouched] = useState({})
  const [phoneTaken, setPhoneTaken] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  // Tài liệu pháp lý đang mở trong modal: { title, url } hoặc null
  const [legalDoc, setLegalDoc] = useState(null)

  useEffect(() => {
    if (!legalDoc) return
    const onKey = (e) => { if (e.key === 'Escape') setLegalDoc(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [legalDoc])

  // Link nằm trong <label>: chặn mặc định để bấm link không tự tick checkbox
  const openLegalDoc = (e, title, url) => {
    e.preventDefault()
    e.stopPropagation()
    setLegalDoc({ title, url })
  }
  const submitting = useRef(false)
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false)
  const [registeredAddress, setRegisteredAddress] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    if (otpCooldown <= 0) return undefined
    const timer = setTimeout(() => setOtpCooldown((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [otpCooldown])

  const values = { username, fullName, phone, otpSent, otpCode, email, password, confirmPassword, terms: termsAccepted }
  const fieldErrors = Object.fromEntries(FIELDS.map((name) => [name, validateField(name, values)]))
  if (!fieldErrors.phone && phoneTaken) fieldErrors.phone = PHONE_TAKEN_MESSAGE
  const canSubmit = FIELDS.every((name) => !fieldErrors[name])
  const errors = Object.fromEntries(FIELDS.map((name) => [name, touched[name] ? fieldErrors[name] : '']))
  const touch = (name) => setTouched((prev) => (prev[name] ? prev : { ...prev, [name]: true }))
  const borderClass = (name) => (errors[name] ? 'border-red-500' : 'border-gray-300')

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting.current) return
    if (!canSubmit) {
      setTouched(Object.fromEntries(FIELDS.map((name) => [name, true])))
      return
    }

    const payload = {
      username: username.trim(),
      fullName: cleanName(fullName).trim().replace(/\s+/g, ' '),
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      password,
      // Vai trò theo BE: Player | Owner
      role: role === 'court_owner' ? 'Owner' : 'Player',
      otpCode: otpCode.trim(),
    }

    submitting.current = true
    setLoading(true)
    try {
      // Firebase: kiểm tra mã SMS trên Firebase rồi gửi ID token cho BE thay vì otpCode.
      if (isFirebasePhoneEnabled) {
        payload.firebaseIdToken = await confirmPhoneCode(payload.phone, payload.otpCode)
        delete payload.otpCode
      }
      await registerUser(payload)
      clearPhoneVerification()
      try {
        localStorage.setItem('sportnexus_user_role', role)
        localStorage.setItem('sportnexus_registered_role', role)
        if (role === 'player') {
          const prevProfile = JSON.parse(localStorage.getItem('player_profile_data') || '{}')
          localStorage.setItem(
            'player_profile_data',
            JSON.stringify({
              ...prevProfile,
              location: cleanAddress(registeredAddress).trim() || prevProfile.location || '',
            })
          )
        }
      } catch { /* bỏ qua khi localStorage bị chặn */ }
      toast.success('Đăng ký tài khoản thành công! Vui lòng đăng nhập.')
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(error?.message || 'Đăng ký thất bại. Vui lòng thử lại.')
    } finally {
      submitting.current = false
      setLoading(false)
    }
  }

  // Rời ô SĐT: kiểm tra trước SĐT đã có tài khoản chưa (lỗi mạng / 429 thì bỏ qua, BE vẫn kiểm tra khi đăng ký)
  const handlePhoneBlur = async () => {
    touch('phone')
    const value = phone.trim()
    if (!PHONE_RE.test(value)) return
    try {
      if (await checkPhone(value)) setPhoneTaken(true)
    } catch { /* bỏ qua */ }
  }

  const handlePhoneChange = (event) => {
    setPhone(event.target.value.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, ''))
    setPhoneTaken(false)
    // Đổi SĐT thì mã OTP cũ không còn dùng được
    if (otpSent) { setOtpSent(false); setOtpCode('') }
  }

  const handleSendOtp = async () => {
    if (fieldErrors.phone) { touch('phone'); return }
    setOtpBusy(true)
    try {
      // GET /api/auth/check-phone: SĐT đã có tài khoản → báo ngay, không gửi SMS
      if (await checkPhone(phone.trim())) {
        setPhoneTaken(true)
        touch('phone')
        return
      }
      let devOtp = null
      // Có cấu hình Firebase → gửi SMS thật qua Firebase (giống app). Chưa có → luồng send-otp cũ của BE.
      if (isFirebasePhoneEnabled) await sendPhoneCode(phone.trim())
      else devOtp = (await sendOtp(phone.trim(), 'REGISTER'))?.devOtp
      setOtpSent(true)
      setOtpCode('')
      setOtpCooldown(OTP_COOLDOWN_SECONDS)
      setTouched((prev) => ({ ...prev, otp: false }))
      toast.success(devOtp ? `Đã gửi mã OTP (môi trường thử nghiệm: ${devOtp}).` : 'Đã gửi mã OTP tới số điện thoại.')
    } catch (error) {
      toast.error(error?.message || 'Không gửi được mã OTP.')
    } finally {
      setOtpBusy(false)
    }
  }

  // Tính độ mạnh mật khẩu
  const calculatePasswordStrength = (pass) => {
    let strength = 0
    if (pass.length >= 8) strength++
    if (pass.length >= 12) strength++
    if (/[a-z]/.test(pass) && /[A-Z]/.test(pass)) strength++
    if (/\d/.test(pass)) strength++
    if (/[^a-zA-Z0-9]/.test(pass)) strength++
    return strength
  }

  const getPasswordStrength = () => {
    const strength = calculatePasswordStrength(password)
    if (strength === 0 || password.length === 0) return { level: 0, text: '', color: 'bg-gray-200' }
    if (strength <= 2) return { level: 1, text: 'Yếu', color: 'bg-red-500' }
    if (strength <= 3) return { level: 2, text: 'Trung bình', color: 'bg-yellow-500' }
    return { level: 3, text: 'Mạnh', color: 'bg-green-500' }
  }

  const passwordStrength = getPasswordStrength()
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword

  return (
    <div className="auth-standalone auth-register sport-animated-bg flex flex-col">


      <main className="auth-standalone-main relative text-gray-900">
        <section className="auth-register-intro" aria-label="Giới thiệu SportNexus">
          <div className="auth-register-intro-content">
            <div className="auth-register-intro-badge">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="9" cy="8" r="3" />
                <path strokeLinecap="round" d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M21 20v-2a6 6 0 0 0-4-5.65" />
              </svg>
              <span>CỘNG ĐỒNG VẬN ĐỘNG VIÊN</span>
            </div>
            <h2 className="auth-register-intro-title">Bứt Phá Đam Mê<br />Cùng <span>SportNexus</span></h2>
            <p className="auth-register-intro-description">Hơn <strong>45.000</strong> tay vợt Cầu lông &amp; Pickleball đang kết nối, đặt sân và giao lưu thi đấu mỗi ngày.</p>
          </div>
        </section>
        <section aria-label="Registration Portal" className="auth-register-panel bg-white/80 backdrop-blur-sm">
          <div className="w-full max-w-xl mx-auto">
            {/* Header */}
            <header className="mb-8">
              <Link to="/" title="Về trang chủ" className="inline-flex items-center gap-2.5 mb-5 hover:opacity-90 transition-opacity">
                <img src="/logo-mark.png" alt="" className="w-10 h-10 object-contain" aria-hidden="true" />
                <img src="/logo-wordmark.png" alt="SportNexus" className="h-6 w-auto object-contain" />
              </Link>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#2D5F3F] mb-2">
                Đăng ký tài khoản
              </h1>
              <p className="text-[#6B7280]">
                Gia nhập cộng đồng thể thao SportNexus ngay hôm nay.
              </p>
            </header>
            
            {/* Form */}
            <form className="space-y-5" onSubmit={handleSubmit} noValidate aria-busy={loading}>
              {/* Vai trò đăng ký: dropdown 2 lựa chọn cố định (không tải từ bảng Role để không lộ Admin) */}
              <div>
                <label htmlFor="register-role" className="block text-sm font-medium text-[#2D5F3F] mb-2">
                  Vai trò đăng ký <span className="text-red-500">*</span>
                </label>
                {/* appearance-none: bỏ padding riêng của select trình duyệt để chữ thẳng hàng với các ô nhập */}
                <div className="relative">
                  <select
                    id="register-role"
                    name="role"
                    value={role}
                    onChange={(event) => setRole(event.target.value)}
                    required
                    aria-describedby="register-role-hint"
                    className="w-full appearance-none pl-4 pr-10 py-3 rounded-lg border border-gray-300 bg-white focus:border-[#4A7C59] focus:ring-2 focus:ring-[#4A7C59]/20 outline-none cursor-pointer"
                  >
                    {ROLE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                  <svg className="w-5 h-5 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
                <p id="register-role-hint" className="mt-1 text-xs text-gray-500">
                  {ROLE_OPTIONS.find((option) => option.value === role)?.hint}
                </p>
              </div>

              {/* Username Field */}
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-[#2D5F3F] mb-2">
                  Tên đăng nhập <span className="text-red-500">*</span>
                </label>
                <input
                  id="username"
                  name="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value.replace(/[^a-zA-Z0-9._]/g, ''))}
                  onBlur={() => touch('username')}
                  autoComplete="username"
                  maxLength={30}
                  required
                  aria-invalid={!!errors.username}
                  aria-describedby="username-error"
                  className={`w-full px-4 py-3 rounded-lg border ${borderClass('username')} focus:border-[#4A7C59] focus:ring-2 focus:ring-[#4A7C59]/20 outline-none`}
                  placeholder="Nhập tên đăng nhập"
                />
                {errors.username && <p id="username-error" role="alert" className="mt-1 text-sm text-red-600">{errors.username}</p>}
              </div>
              {/* Full Name Field */}
              <div>
                <label className="block text-sm font-medium text-[#2D5F3F] mb-2" htmlFor="full-name">
                  Họ và tên <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <input
                    className={`w-full pl-10 pr-4 py-3 rounded-lg border ${borderClass('fullName')} focus:border-[#4A7C59] focus:ring-2 focus:ring-[#4A7C59]/20 outline-none transition-all`}
                    id="full-name"
                    name="fullName"
                    value={fullName}
                    // Chặn số và ký tự đặc biệt (@, !, #...): chỉ giữ chữ cái (kể cả dấu tiếng Việt) và khoảng trắng
                    onChange={(event) => setFullName(event.target.value)}
                    onBlur={() => { setFullName(cleanName(fullName)); touch('fullName') }}
                    autoComplete="name"
                    maxLength={100}
                    aria-invalid={!!errors.fullName}
                    aria-describedby="fullName-error"
                    placeholder="Ví dụ: Nguyễn Văn A"
                    required 
                    type="text"
                  />
                </div>
                {errors.fullName && <p id="fullName-error" role="alert" className="mt-1 text-sm text-red-600">{errors.fullName}</p>}
              </div>
              
              {/* Phone & Email Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Phone Field */}
                <div>
                  <label className="block text-sm font-medium text-[#2D5F3F] mb-2" htmlFor="phone">
                    Số điện thoại <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-gray-600 text-sm font-medium">+84</span>
                    </div>
                    <input
                      className={`w-full pl-12 pr-4 py-3 rounded-lg border ${borderClass('phone')} focus:border-[#4A7C59] focus:ring-2 focus:ring-[#4A7C59]/20 outline-none transition-all`}
                      id="phone"
                      name="phone"
                      value={phone}
                      onChange={handlePhoneChange}
                      onBlur={handlePhoneBlur}
                      autoComplete="tel"
                      inputMode="numeric"
                      maxLength={12}
                      aria-invalid={!!errors.phone}
                      aria-describedby="phone-error"
                      placeholder="0912 345 678"
                      required 
                      type="tel"
                    />
                  </div>
                  {errors.phone && <p id="phone-error" role="alert" className="mt-1 text-sm text-red-600">{errors.phone}</p>}
                  <div className="snx-row" style={{ marginTop: 8 }}>
                    <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={otpBusy || otpCooldown > 0 || !!fieldErrors.phone} onClick={handleSendOtp}>
                      {otpBusy ? 'Đang gửi...' : otpCooldown > 0 ? `Gửi lại sau ${otpCooldown}s` : otpSent ? 'Gửi lại mã OTP' : 'Gửi mã OTP'}
                    </button>
                    {otpSent && (
                        <input className="snx-input" style={{ flex: '1 1 110px', minHeight: 32, height: 32 }} inputMode="numeric" maxLength={6} placeholder="Mã OTP (6 số)" aria-label="Mã OTP" value={otpCode} aria-invalid={!!errors.otp} onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))} onBlur={() => touch('otp')} />
                    )}
                  </div>
                  {errors.otp && <p role="alert" className="mt-1 text-sm text-red-600">{errors.otp}</p>}
                </div>

                {/* Email Field */}
                <div>
                  <label className="block text-sm font-medium text-[#2D5F3F] mb-2" htmlFor="email">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <input
                      className={`w-full pl-10 pr-4 py-3 rounded-lg border ${borderClass('email')} focus:border-[#4A7C59] focus:ring-2 focus:ring-[#4A7C59]/20 outline-none transition-all`}
                      id="email"
                      name="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value.replace(/\s/g, ''))}
                      onBlur={() => touch('email')}
                      autoComplete="email"
                      maxLength={254}
                      aria-invalid={!!errors.email}
                      aria-describedby="email-error"
                      placeholder="email@example.com"
                      required 
                      type="email"
                    />
                  </div>
                  {errors.email && <p id="email-error" role="alert" className="mt-1 text-sm text-red-600">{errors.email}</p>}
                </div>
              </div>

              {/* Địa chỉ đăng ký người chơi (dùng để gợi ý Sàn ghép trận & Kèo ghép từ gần đến xa) */}
              {role === 'player' && (
                <div>
                  <label className="block text-sm font-medium text-[#2D5F3F] mb-2" htmlFor="registered-address">
                    Địa chỉ / Khu vực đăng ký hoạt động
                  </label>
                  <input
                    id="registered-address"
                    name="registeredAddress"
                    type="text"
                    value={registeredAddress}
                    // Chặn ký tự đặc biệt: giữ chữ, số, khoảng trắng và , . / -
                    onChange={(e) => setRegisteredAddress(e.target.value)}
                    onBlur={() => setRegisteredAddress(cleanAddress(registeredAddress))}
                    maxLength={255}
                    placeholder="Tên đường, phường, tỉnh..."
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-[#4A7C59] focus:ring-2 focus:ring-[#4A7C59]/20 outline-none transition-all text-sm"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Hệ thống sẽ tự động gợi ý Sàn ghép trận, Kèo ghép &amp; Bảng tin cộng đồng từ nơi gần địa chỉ này nhất đến xa nhất.
                  </p>
                </div>
              )}

              {/* Password Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Password Field */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-[#2D5F3F]" htmlFor="password">
                      Mật khẩu <span className="text-red-500">*</span>
                    </label>
                    {password.length > 0 && (
                      <span className={`text-xs font-semibold ${
                        passwordStrength.level === 1 ? 'text-red-500' : 
                        passwordStrength.level === 2 ? 'text-yellow-600' : 
                        'text-green-600'
                      }`}>
                        {passwordStrength.text}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                    </div>
                    <input
                      className={`w-full pl-10 pr-10 py-3 rounded-lg border ${borderClass('password')} focus:border-[#4A7C59] focus:ring-2 focus:ring-[#4A7C59]/20 outline-none transition-all`}
                      id="password"
                      name="password"
                      autoComplete="new-password"
                      aria-invalid={!!errors.password}
                      aria-describedby="password-error"
                      placeholder="Nhập mật khẩu an toàn"
                      required 
                      type={passwordVisible ? 'text' : 'password'}
                      value={password}
                      maxLength={64}
                      onChange={(e) => setPassword(e.target.value)}
                      onBlur={() => touch('password')}
                    />
                    <button
                      aria-label="Toggle password visibility" 
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-[#4A7C59]" 
                      onClick={(e) => { e.preventDefault(); setPasswordVisible(!passwordVisible) }} 
                      type="button"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        {passwordVisible ? (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        ) : (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        )}
                      </svg>
                    </button>
                  </div>
                  {errors.password && <p id="password-error" role="alert" className="mt-1 text-sm text-red-600">{errors.password}</p>}
                  {/* Password Strength Indicator */}
                  {password.length > 0 && (
                    <div className="mt-2">
                      <div className="flex gap-1">
                        <div className={`h-1.5 flex-1 rounded-full transition-colors ${
                          passwordStrength.level >= 1 ? passwordStrength.color : 'bg-gray-200'
                        }`} />
                        <div className={`h-1.5 flex-1 rounded-full transition-colors ${
                          passwordStrength.level >= 2 ? passwordStrength.color : 'bg-gray-200'
                        }`} />
                        <div className={`h-1.5 flex-1 rounded-full transition-colors ${
                          passwordStrength.level >= 3 ? passwordStrength.color : 'bg-gray-200'
                        }`} />
                      </div>
                    </div>
                  )}
                </div>

                {/* Confirm Password Field */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-[#2D5F3F]" htmlFor="confirm-password">
                      Xác nhận mật khẩu <span className="text-red-500">*</span>
                    </label>
                    {confirmPassword.length > 0 && (
                      <span className={`text-xs font-semibold ${passwordsMatch ? 'text-green-600' : 'text-red-500'}`}>
                        {passwordsMatch ? '✓ Khớp' : '✗ Không khớp'}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <input 
                      className={`w-full pl-10 pr-10 py-3 rounded-lg border ${
                        confirmPassword.length > 0 
                          ? passwordsMatch 
                            ? 'border-green-500 focus:border-green-600 focus:ring-green-500/20' 
                            : 'border-red-500 focus:border-red-600 focus:ring-red-500/20'
                          : 'border-gray-300 focus:border-[#4A7C59] focus:ring-[#4A7C59]/20'
                      } focus:ring-2 outline-none transition-all`}
                      id="confirm-password"
                      name="confirmPassword"
                      autoComplete="new-password"
                      aria-invalid={!!errors.confirmPassword}
                      aria-describedby="confirmPassword-error"
                      placeholder="Nhập lại mật khẩu"
                      required 
                      type={confirmPasswordVisible ? 'text' : 'password'}
                      value={confirmPassword}
                      maxLength={64}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      onBlur={() => touch('confirmPassword')}
                    />
                    <button
                      aria-label="Toggle confirm password visibility" 
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-[#4A7C59]" 
                      onClick={(e) => { e.preventDefault(); setConfirmPasswordVisible(!confirmPasswordVisible) }} 
                      type="button"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        {confirmPasswordVisible ? (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        ) : (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        )}
                      </svg>
                    </button>
                  </div>
                  {errors.confirmPassword && <p id="confirmPassword-error" role="alert" className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>}
                </div>
              </div>

              {/* Agreement Checkbox */}
              <div className="flex items-start gap-3 pt-2">
                <input
                  className="w-4 h-4 mt-1 rounded border-gray-300 text-[#4A7C59] focus:ring-[#4A7C59] cursor-pointer"
                  id="terms"
                  name="terms"
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => { setTermsAccepted(e.target.checked); touch('terms') }}
                  required
                />
                <label className="text-sm text-gray-600 leading-relaxed cursor-pointer" htmlFor="terms">
                  Tôi đồng ý với{' '}
                  <a
                    href="/legal/dieu-khoan-dich-vu.pdf"
                    onClick={(e) => openLegalDoc(e, 'Điều khoản dịch vụ', '/legal/dieu-khoan-dich-vu.pdf')}
                    className="text-[#4A7C59] hover:underline font-medium"
                  >Điều khoản dịch vụ</a>
                  {' '}và{' '}
                  <a
                    href="/legal/chinh-sach-bao-mat.pdf"
                    onClick={(e) => openLegalDoc(e, 'Chính sách bảo mật', '/legal/chinh-sach-bao-mat.pdf')}
                    className="text-[#4A7C59] hover:underline font-medium"
                  >Chính sách bảo mật</a>
                  {' '}của SportNexus.
                </label>
              </div>
              
              {errors.terms && <p role="alert" className="text-sm text-red-600">{errors.terms}</p>}
              {/* Primary Create Account Button */}
              <div className="pt-2">
                <button 
                  className="w-full py-4 px-6 rounded-xl font-bold text-base text-white bg-[#4A7C59] hover:bg-[#3D6549] transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#4A7C59] disabled:hover:translate-y-0 disabled:shadow-none"
                  type="submit" disabled={loading || !canSubmit}
                >
                  {loading ? 'Đang đăng ký...' : 'TẠO TÀI KHOẢN NGAY'}
                </button>
                {!canSubmit && !loading && (
                  <p className="mt-2 text-xs text-center text-gray-500">Điền đủ và đúng các thông tin bắt buộc (*) và xác thực OTP để tạo tài khoản.</p>
                )}
              </div>
            </form>
            
            {/* Social Divider */}
            <div className="my-6 relative flex py-2 items-center">
              <div className="flex-grow border-t border-gray-300" />
              <span className="flex-shrink mx-4 text-sm text-gray-500 uppercase tracking-wider">
                Hoặc đăng ký nhanh bằng
              </span>
              <div className="flex-grow border-t border-gray-300" />
            </div>
            
            {/* Đăng ký nhanh bằng Google / Facebook: tạo tài khoản theo vai trò đang chọn */}
            <SocialLoginButtons mode="register" role={role === 'court_owner' ? 'Owner' : 'Player'} />

            {/* Bottom Sign In Link */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-600">
                Bạn đã có tài khoản?{' '}
                <Link className="text-[#4A7C59] font-semibold hover:underline" to="/login">
                  Đăng nhập ngay
                </Link>
              </p>
            </div>
            
          </div>
        </section>
      </main>

      {/* Modal xem Điều khoản dịch vụ / Chính sách bảo mật (PDF trong public/legal) */}
      {legalDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setLegalDoc(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={legalDoc.title}
            className="flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b px-5 py-3">
              <h2 className="text-lg font-bold text-gray-800">{legalDoc.title}</h2>
              <div className="flex items-center gap-2">
                <a
                  href={legalDoc.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-medium text-[#4A7C59] hover:underline"
                >
                  Mở tab mới
                </a>
                <button
                  type="button"
                  onClick={() => setLegalDoc(null)}
                  aria-label="Đóng"
                  className="rounded-lg px-2 py-1 text-xl leading-none text-gray-500 hover:bg-gray-100"
                >
                  ×
                </button>
              </div>
            </div>
            <iframe title={legalDoc.title} src={legalDoc.url} className="w-full flex-1 border-0" />
            <div className="flex justify-end gap-2 border-t px-5 py-3">
              <button
                type="button"
                onClick={() => setLegalDoc(null)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => { setTermsAccepted(true); touch('terms'); setLegalDoc(null) }}
                className="rounded-lg bg-[#4A7C59] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3D6549]"
              >
                Tôi đã đọc và đồng ý
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Register
