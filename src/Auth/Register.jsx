import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell, { PasswordToggle } from './AuthShell.jsx'

import { toast } from 'sonner'
import { checkPhone, registerUser, resendSecondsOf, sendOtp } from '../api/auth/authApi.js'
import SocialLoginButtons from './SocialLoginButtons.jsx'
import { clearPhoneVerification, confirmPhoneCode, isFirebasePhoneEnabled, sendPhoneCode } from './firebasePhone.js'

// Vai trò đăng ký công khai: chỉ Player / Owner (Admin không đăng ký qua form này)
const ROLE_OPTIONS = [
  { value: 'player', label: 'Người chơi', hint: 'Đặt sân, ghép kèo giao lưu và tham gia giải đấu.' },
  { value: 'court_owner', label: 'Chủ sân', hint: 'Quản lý cụm sân, bảng giá, lịch đặt và doanh thu.' },
]

const PHONE_RE = /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/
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
      toast.success('Đăng ký tài khoản thành công. Vui lòng đăng nhập.')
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
      let otpData = null
      // Có cấu hình Firebase → gửi SMS thật qua Firebase (giống app). Chưa có → luồng send-otp cũ của BE.
      if (isFirebasePhoneEnabled) await sendPhoneCode(phone.trim())
      else otpData = await sendOtp(phone.trim(), 'REGISTER')
      const devOtp = otpData?.devOtp
      setOtpSent(true)
      setOtpCode('')
      setOtpCooldown(resendSecondsOf(otpData))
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
    <AuthShell wide>
      <h1 className="au-title">Tạo tài khoản SportNexus</h1>
      <p className="au-sub">Các ô có dấu * là bắt buộc. Số điện thoại cần xác thực bằng mã OTP.</p>

      <form className="au-form" onSubmit={handleSubmit} noValidate aria-busy={loading}>
        {/* Vai trò đăng ký: 2 lựa chọn cố định (không tải từ bảng Role để không lộ Admin) */}
        <fieldset className="au-section">
          <legend className="au-section-title">Bạn đăng ký với vai trò</legend>
          <div className="au-roles">
            {ROLE_OPTIONS.map((option) => (
              <label key={option.value} className="au-role">
                <input type="radio" name="role" value={option.value} checked={role === option.value} onChange={() => setRole(option.value)} />
                <span className="au-role-name">{option.label}</span>
                <span className="au-role-hint">{option.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="au-section">
          <legend className="au-section-title">Thông tin tài khoản</legend>
          <div className="au-grid-2">
            <div className="au-field">
              <label htmlFor="username" className="au-label">Tên đăng nhập *</label>
              <input
                id="username"
                name="username"
                className="au-input"
                value={username}
                onChange={(event) => setUsername(event.target.value.replace(/[^a-zA-Z0-9._]/g, ''))}
                onBlur={() => touch('username')}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={30}
                required
                aria-invalid={!!errors.username}
                aria-describedby={errors.username ? 'username-error' : 'username-hint'}
              />
              {errors.username
                ? <p id="username-error" className="au-error">{errors.username}</p>
                : <p id="username-hint" className="au-hint">3–30 ký tự, viết liền không dấu.</p>}
            </div>
            <div className="au-field">
              <label htmlFor="full-name" className="au-label">Họ và tên *</label>
              <input
                id="full-name"
                name="fullName"
                type="text"
                className="au-input"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                onBlur={() => { setFullName(cleanName(fullName)); touch('fullName') }}
                autoComplete="name"
                maxLength={100}
                required
                aria-invalid={!!errors.fullName}
                aria-describedby="fullName-error"
              />
              {errors.fullName && <p id="fullName-error" className="au-error">{errors.fullName}</p>}
            </div>
          </div>
        </fieldset>

        <fieldset className="au-section">
          <legend className="au-section-title">Liên hệ</legend>
          <div className="au-field">
            <label htmlFor="phone" className="au-label">Số điện thoại *</label>
            <div className="au-inline">
              <input
                id="phone"
                name="phone"
                type="tel"
                className="au-input"
                value={phone}
                onChange={handlePhoneChange}
                onBlur={handlePhoneBlur}
                autoComplete="tel"
                inputMode="numeric"
                maxLength={12}
                required
                placeholder="0912345678"
                aria-invalid={!!errors.phone}
                aria-describedby="phone-error"
              />
              <button type="button" className="au-btn au-btn--secondary" disabled={otpBusy || otpCooldown > 0 || !!fieldErrors.phone} onClick={handleSendOtp}>
                {otpBusy ? 'Đang gửi…' : otpCooldown > 0 ? `Gửi lại sau ${otpCooldown}s` : otpSent ? 'Gửi lại mã' : 'Gửi mã OTP'}
              </button>
            </div>
            {errors.phone && <p id="phone-error" className="au-error">{errors.phone}</p>}
          </div>
          {otpSent && (
            <div className="au-field">
              <label htmlFor="otp" className="au-label">Mã OTP *</label>
              <input
                id="otp"
                className="au-input"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                onBlur={() => touch('otp')}
                aria-invalid={!!errors.otp}
                aria-describedby={errors.otp ? 'otp-error' : 'otp-hint'}
              />
              {errors.otp
                ? <p id="otp-error" className="au-error">{errors.otp}</p>
                : <p id="otp-hint" className="au-hint">Nhập 6 chữ số vừa gửi tới số điện thoại của bạn.</p>}
            </div>
          )}
          {!otpSent && errors.otp && <p className="au-error">{errors.otp}</p>}
          <div className="au-field">
            <label htmlFor="email" className="au-label">Email *</label>
            <input
              id="email"
              name="email"
              type="email"
              className="au-input"
              value={email}
              onChange={(event) => setEmail(event.target.value.replace(/\s/g, ''))}
              onBlur={() => touch('email')}
              autoComplete="email"
              maxLength={254}
              required
              aria-invalid={!!errors.email}
              aria-describedby="email-error"
            />
            {errors.email && <p id="email-error" className="au-error">{errors.email}</p>}
          </div>
          {/* Khu vực hoạt động của người chơi: dùng để gợi ý kèo / bảng tin từ gần đến xa */}
          {role === 'player' && (
            <div className="au-field">
              <label htmlFor="registered-address" className="au-label">Khu vực hay chơi <span className="au-optional">(không bắt buộc)</span></label>
              <input
                id="registered-address"
                name="registeredAddress"
                type="text"
                className="au-input"
                value={registeredAddress}
                onChange={(e) => setRegisteredAddress(e.target.value)}
                onBlur={() => setRegisteredAddress(cleanAddress(registeredAddress))}
                maxLength={255}
                placeholder="Tên đường, phường, tỉnh"
                aria-describedby="address-hint"
              />
              <p id="address-hint" className="au-hint">Kèo ghép và bảng tin cộng đồng sẽ ưu tiên nơi gần khu vực này.</p>
            </div>
          )}
        </fieldset>

        <fieldset className="au-section">
          <legend className="au-section-title">Mật khẩu</legend>
          <div className="au-grid-2">
            <div className="au-field">
              <div className="au-label-row">
                <label htmlFor="password" className="au-label">Mật khẩu *</label>
                {password.length > 0 && <span className="au-hint">{passwordStrength.text}</span>}
              </div>
              <div className="au-input-wrap">
                <input
                  id="password"
                  name="password"
                  className="au-input au-input--with-btn"
                  type={passwordVisible ? 'text' : 'password'}
                  value={password}
                  maxLength={64}
                  autoComplete="new-password"
                  required
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => touch('password')}
                  aria-invalid={!!errors.password}
                  aria-describedby="password-error"
                />
                <PasswordToggle visible={passwordVisible} onToggle={() => setPasswordVisible((v) => !v)} />
              </div>
              {password.length > 0 && (
                <div className="au-strength" data-level={passwordStrength.level} aria-hidden="true"><span /><span /><span /></div>
              )}
              {errors.password && <p id="password-error" className="au-error">{errors.password}</p>}
            </div>
            <div className="au-field">
              <div className="au-label-row">
                <label htmlFor="confirm-password" className="au-label">Nhập lại mật khẩu *</label>
                {confirmPassword.length > 0 && (
                  <span className="au-hint" style={{ color: passwordsMatch ? '#15803d' : '#b91c1c' }}>{passwordsMatch ? 'Đã khớp' : 'Chưa khớp'}</span>
                )}
              </div>
              <div className="au-input-wrap">
                <input
                  id="confirm-password"
                  name="confirmPassword"
                  className="au-input au-input--with-btn"
                  type={confirmPasswordVisible ? 'text' : 'password'}
                  value={confirmPassword}
                  maxLength={64}
                  autoComplete="new-password"
                  required
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() => touch('confirmPassword')}
                  aria-invalid={!!errors.confirmPassword}
                  aria-describedby="confirmPassword-error"
                />
                <PasswordToggle visible={confirmPasswordVisible} onToggle={() => setConfirmPasswordVisible((v) => !v)} />
              </div>
              {errors.confirmPassword && <p id="confirmPassword-error" className="au-error">{errors.confirmPassword}</p>}
            </div>
          </div>
        </fieldset>

        <div className="au-field">
          <label className="au-check" htmlFor="terms">
            <input
              id="terms"
              name="terms"
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => { setTermsAccepted(e.target.checked); touch('terms') }}
              required
              aria-invalid={!!errors.terms}
            />
            <span>
              Tôi đồng ý với{' '}
              <a href="/legal/dieu-khoan-dich-vu.pdf" className="au-link" onClick={(e) => openLegalDoc(e, 'Điều khoản dịch vụ', '/legal/dieu-khoan-dich-vu.pdf')}>Điều khoản dịch vụ</a>
              {' '}và{' '}
              <a href="/legal/chinh-sach-bao-mat.pdf" className="au-link" onClick={(e) => openLegalDoc(e, 'Chính sách bảo mật', '/legal/chinh-sach-bao-mat.pdf')}>Chính sách bảo mật</a>
              {' '}của SportNexus.
            </span>
          </label>
          {errors.terms && <p className="au-error">{errors.terms}</p>}
        </div>

        <div className="au-field">
          <button className="au-btn au-btn--primary" type="submit" disabled={loading}>
            {loading && <span className="au-spinner" aria-hidden="true" />}
            {loading ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}
          </button>
          {!canSubmit && !loading && (
            <p className="au-hint" style={{ textAlign: 'center' }}>Điền đủ các ô bắt buộc và xác thực OTP để tạo tài khoản.</p>
          )}
        </div>
      </form>

      <div className="au-divider">hoặc đăng ký nhanh</div>

      {/* Đăng ký nhanh bằng Google / Facebook: tạo tài khoản theo vai trò đang chọn */}
      <SocialLoginButtons mode="register" role={role === 'court_owner' ? 'Owner' : 'Player'} />

      <p className="au-foot">
        Đã có tài khoản? <Link className="au-link" to="/login">Đăng nhập</Link>
      </p>

      {/* Modal xem Điều khoản dịch vụ / Chính sách bảo mật (PDF trong public/legal) */}
      {legalDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setLegalDoc(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={legalDoc.title}
            className="flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b px-5 py-3">
              <h2 className="text-lg font-bold text-gray-800">{legalDoc.title}</h2>
              <a href={legalDoc.url} target="_blank" rel="noreferrer" className="au-link" style={{ fontSize: 14 }}>Mở tab mới</a>
            </div>
            <iframe title={legalDoc.title} src={legalDoc.url} className="w-full flex-1 border-0" />
            <div className="flex justify-end gap-2 border-t px-5 py-3">
              <button type="button" className="au-btn au-btn--secondary" onClick={() => setLegalDoc(null)}>Đóng</button>
              <button type="button" className="au-btn au-btn--primary" style={{ width: 'auto' }} onClick={() => { setTermsAccepted(true); touch('terms'); setLegalDoc(null) }}>
                Đồng ý điều khoản
              </button>
            </div>
          </div>
        </div>
      )}
    </AuthShell>
  )
}

export default Register
