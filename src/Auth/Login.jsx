import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { toast } from 'sonner'
import { loginUser } from '../api/auth/authApi.js'
import { finishLogin } from './finishLogin.js'
import SocialLoginButtons from './SocialLoginButtons.jsx'
import { useAuth } from '../context/authContext.js'
import AuthShell, { PasswordToggle } from './AuthShell.jsx'

function Login() {
  const { login: contextLogin } = useAuth()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const navigate = useNavigate()

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    if (isLoading) return
    setErrorMessage('')
    setIsLoading(true)

    try {
      const data = await loginUser({ username: identifier.trim(), password })
      const targetRoute = finishLogin(data, { contextLogin, identifier: identifier.trim() })
      const { fullName } = data
      try { localStorage.removeItem('sportnexus_auth_token') } catch { /* bỏ qua */ }

      toast.success(`Đăng nhập thành công. Chào mừng ${fullName || identifier}.`)
      navigate(targetRoute, { replace: true })
    } catch (err) {
      console.error('Login error:', err)
      // Lỗi hiện ngay trên form (role="alert"), không bật thêm toast trùng nội dung
      setErrorMessage(err.message || 'Tài khoản hoặc mật khẩu không chính xác.')
    } finally {
      setIsLoading(false)
    }
  }

  const clearError = () => { if (errorMessage) setErrorMessage('') }

  return (
    <AuthShell>
        <h1 className="au-title">Đăng nhập SportNexus</h1>
        <p className="au-sub">Dùng tên đăng nhập, email hoặc số điện thoại đã đăng ký.</p>

      <form onSubmit={handleLoginSubmit} className="au-form" noValidate aria-busy={isLoading}>
        {errorMessage && (
          <div className="au-alert" role="alert">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="au-field">
          <label htmlFor="login-identifier" className="au-label">Tên đăng nhập, email hoặc số điện thoại</label>
          <input
            type="text"
            id="login-identifier"
            className="au-input"
            value={identifier}
            onChange={(e) => { setIdentifier(e.target.value); clearError() }}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            disabled={isLoading}
          />
        </div>

        <div className="au-field">
          <div className="au-label-row">
            <label htmlFor="login-password" className="au-label">Mật khẩu</label>
            <Link to="/forgot-password" className="au-link" style={{ fontSize: 14 }}>Quên mật khẩu?</Link>
          </div>
          <div className="au-input-wrap">
            <input
              type={passwordVisible ? 'text' : 'password'}
              id="login-password"
              className="au-input au-input--with-btn"
              value={password}
              onChange={(e) => { setPassword(e.target.value); clearError() }}
              autoComplete="current-password"
              required
              disabled={isLoading}
            />
            <PasswordToggle visible={passwordVisible} onToggle={() => setPasswordVisible((v) => !v)} disabled={isLoading} />
          </div>
        </div>

        <button type="submit" className="au-btn au-btn--primary" disabled={isLoading || !identifier.trim() || !password}>
          {isLoading && <span className="au-spinner" aria-hidden="true" />}
          {isLoading ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>

      <div className="au-divider">hoặc</div>

      {/* Đăng nhập Google / Facebook (POST /api/auth/google | /api/auth/facebook) */}
      <SocialLoginButtons mode="login" />

      <p className="au-foot">
        Chưa có tài khoản? <Link to="/register" className="au-link">Tạo tài khoản</Link>
      </p>
    </AuthShell>
  )
}

export default Login
