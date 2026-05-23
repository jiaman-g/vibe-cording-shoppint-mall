import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loginUser, type AuthUser } from '@/api/auth'
import { useAuth } from '@/context/AuthContext'
import { IconEye, IconEyeOff } from '@/components/signup/FormIcons'
import './LoginPage.css'

const SOCIAL_PROVIDERS = [
  { id: 'naver', label: '네이버', className: 'login-social--naver', letter: 'N' },
  { id: 'kakao', label: '카카오', className: 'login-social--kakao', letter: 'K' },
  { id: 'google', label: '구글', className: 'login-social--google', letter: 'G' },
  { id: 'apple', label: 'Apple', className: 'login-social--apple', letter: '' },
  { id: 'facebook', label: 'Facebook', className: 'login-social--facebook', letter: 'f' },
] as const

export default function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [keepLoggedIn, setKeepLoggedIn] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setMessage(null)

    if (!email.trim() || !password) {
      setMessage({ type: 'err', text: '이메일과 비밀번호를 입력해 주세요.' })
      return
    }

    setSubmitting(true)
    try {
      const result = await loginUser({ email, password })

      if (result.ok) {
        login(result.token, result.user as AuthUser, keepLoggedIn)
        setMessage({ type: 'ok', text: result.message })
        navigate('/', { replace: true })
      } else if ('error' in result) {
        setMessage({ type: 'err', text: result.error })
      }
    } catch {
      setMessage({
        type: 'err',
        text: '서버에 연결할 수 없습니다. 백엔드가 실행 중인지 확인해 주세요.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  function handleSocialDemo(name: string) {
    window.alert(`${name} 간편 로그인은 데모 UI입니다. 이메일 로그인을 이용해 주세요.`)
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <header className="login-header">
          <p className="login-brand">쇼핑몰 데모</p>
          <h1 className="login-title">로그인</h1>
        </header>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="login-field">
            <input
              id="login-email"
              type="email"
              name="email"
              autoComplete="email"
              className="login-input"
              placeholder="이메일을 입력하세요"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="login-field">
            <div className="login-input-wrap">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                className="login-input login-input--with-icon"
                placeholder="비밀번호를 입력하세요"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="login-eye"
                aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <IconEyeOff /> : <IconEye />}
              </button>
            </div>
          </div>

          <div className="login-options">
            <label className="login-remember">
              <input
                type="checkbox"
                checked={keepLoggedIn}
                onChange={(e) => setKeepLoggedIn(e.target.checked)}
              />
              <span>로그인 유지</span>
            </label>
            <button
              type="button"
              className="login-text-link"
              onClick={() => window.alert('비밀번호 찾기는 준비 중입니다.')}
            >
              비밀번호 찾기
            </button>
          </div>

          {message ? (
            <p
              className={
                message.type === 'ok' ? 'login-feedback login-feedback--ok' : 'login-feedback login-feedback--err'
              }
              role="alert"
            >
              {message.text}
            </p>
          ) : null}

          <button type="submit" className="login-submit" disabled={submitting}>
            {submitting ? '로그인 중…' : '이메일로 로그인'}
          </button>
        </form>

        <nav className="login-links" aria-label="계정 관련 링크">
          <Link to="/signup">회원가입</Link>
          <span className="login-links-divider" aria-hidden />
          <button
            type="button"
            className="login-links-btn"
            onClick={() => window.alert('이메일 찾기는 준비 중입니다.')}
          >
            이메일 찾기
          </button>
        </nav>

        <div className="login-divider">
          <span>간편로그인</span>
        </div>

        <div className="login-social-row" role="group" aria-label="간편 로그인">
          {SOCIAL_PROVIDERS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`login-social ${p.className}`}
              aria-label={`${p.label}로 로그인`}
              onClick={() => handleSocialDemo(p.label)}
            >
              {p.id === 'apple' ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M17.05 20.28c-.98.95-2.05 1.88-3.3 1.9-1.24.02-1.64-.74-3.06-.74-1.42 0-1.86.72-3.03.76-1.22.04-2.14-1.24-3.12-2.19C2.79 17.25 1.38 12.45 3.37 9.5c.99-1.43 2.56-2.3 4.34-2.32 1.27-.02 2.47.86 3.06.86.59 0 2.03-1.06 3.42-.9.58.02 2.22.24 3.27 1.79-.09.06-1.95 1.14-1.93 3.4.03 2.68 2.35 3.58 2.38 3.59-.03.07-.36 1.24-1.19 2.42zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                </svg>
              ) : (
                <span className="login-social-letter">{p.letter}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
