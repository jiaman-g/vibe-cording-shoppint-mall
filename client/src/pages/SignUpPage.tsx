import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { registerUser } from '@/api/users'
import {
  IconEye,
  IconEyeOff,
  IconLock,
  IconMail,
  IconPhone,
  IconUser,
} from '@/components/signup/FormIcons'
import './SignUpPage.css'

function isStrongPassword(value: string): boolean {
  if (value.length < 8) return false
  const hasLetter = /[A-Za-z]/.test(value)
  const hasNumber = /\d/.test(value)
  const hasSpecial = /[^A-Za-z0-9]/.test(value)
  return hasLetter && hasNumber && hasSpecial
}

function formatPhoneDisplay(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 3) return d
  if (d.length <= 7) return `${d.slice(0, 3)}-${d.slice(3)}`
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`
}

export default function SignUpPage() {
  const navigate = useNavigate()
  const [signupComplete, setSignupComplete] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false)

  const [agreeTerms, setAgreeTerms] = useState(false)
  const [agreePrivacy, setAgreePrivacy] = useState(false)
  const [agreeMarketing, setAgreeMarketing] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  )

  const agreeAllChecked = agreeTerms && agreePrivacy && agreeMarketing

  function toggleAgreeAll(checked: boolean) {
    setAgreeTerms(checked)
    setAgreePrivacy(checked)
    setAgreeMarketing(checked)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setMessage(null)

    const nameTrimmed = name.trim()
    if (!nameTrimmed) {
      setMessage({ type: 'err', text: '이름을 입력해 주세요.' })
      return
    }

    const phoneDigits = phone.replace(/\D/g, '')
    if (phoneDigits.length < 10) {
      setMessage({ type: 'err', text: '전화번호를 올바르게 입력해 주세요.' })
      return
    }

    if (!isStrongPassword(password)) {
      setMessage({
        type: 'err',
        text: '비밀번호는 8자 이상이며 영문, 숫자, 특수문자를 포함해야 합니다.',
      })
      return
    }

    if (password !== passwordConfirm) {
      setMessage({ type: 'err', text: '비밀번호가 일치하지 않습니다.' })
      return
    }

    if (!agreeTerms || !agreePrivacy) {
      setMessage({ type: 'err', text: '필수 약관에 동의해 주세요.' })
      return
    }

    setSubmitting(true)
    try {
      const result = await registerUser({
        email: email.trim(),
        name: nameTrimmed,
        password,
        user_type: 'customer',
        phone: formatPhoneDisplay(phone),
      })

      if (result.ok) {
        setSignupComplete(true)
        setMessage(null)
      } else if ('error' in result) {
        setMessage({
          type: 'err',
          text: result.error,
        })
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

  if (signupComplete) {
    return (
      <div className="signup-page">
        <div className="signup-card">
          <div className="signup-success">
            <h1 className="signup-success-title">회원가입을 축하드립니다!</h1>
            <p className="signup-success-text">
              가입이 완료되었습니다. 로그인 후 쇼핑을 시작해 보세요.
            </p>
            <button
              type="button"
              className="signup-submit"
              onClick={() => navigate('/login')}
            >
              로그인
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="signup-page">
      <div className="signup-card">
        <header className="signup-header">
          <h1 className="signup-title">회원가입</h1>
          <p className="signup-subtitle">새로운 계정을 만들어 쇼핑을 시작하세요</p>
        </header>

        <form className="signup-form" onSubmit={handleSubmit} noValidate>
          <div className="signup-field">
            <label className="signup-label" htmlFor="signup-name">
              이름
            </label>
            <div className="signup-input-wrap">
              <IconUser className="signup-input-icon" aria-hidden />
              <input
                id="signup-name"
                type="text"
                name="name"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="홍길동"
              />
            </div>
          </div>

          <div className="signup-field">
            <label className="signup-label" htmlFor="signup-email">
              이메일
            </label>
            <div className="signup-input-wrap">
              <IconMail className="signup-input-icon" aria-hidden />
              <input
                id="signup-email"
                type="email"
                name="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
              />
            </div>
          </div>

          <div className="signup-field">
            <label className="signup-label" htmlFor="signup-phone">
              전화번호
            </label>
            <div className="signup-input-wrap">
              <IconPhone className="signup-input-icon" aria-hidden />
              <input
                id="signup-phone"
                type="tel"
                name="phone"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => setPhone(formatPhoneDisplay(e.target.value))}
                placeholder="010-1234-5678"
                inputMode="numeric"
              />
            </div>
          </div>

          <div className="signup-field">
            <label className="signup-label" htmlFor="signup-password">
              비밀번호
            </label>
            <div className="signup-input-wrap">
              <IconLock className="signup-input-icon" aria-hidden />
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호를 입력하세요"
              />
              <button
                type="button"
                className="signup-eye"
                aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <IconEyeOff /> : <IconEye />}
              </button>
            </div>
            <p className="signup-hint">8자 이상, 영문, 숫자, 특수문자 포함</p>
          </div>

          <div className="signup-field">
            <label className="signup-label" htmlFor="signup-password-confirm">
              비밀번호 확인
            </label>
            <div className="signup-input-wrap">
              <IconLock className="signup-input-icon" aria-hidden />
              <input
                id="signup-password-confirm"
                type={showPasswordConfirm ? 'text' : 'password'}
                name="passwordConfirm"
                autoComplete="new-password"
                required
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                placeholder="비밀번호를 다시 입력하세요"
              />
              <button
                type="button"
                className="signup-eye"
                aria-label={showPasswordConfirm ? '비밀번호 숨기기' : '비밀번호 보기'}
                onClick={() => setShowPasswordConfirm((v) => !v)}
              >
                {showPasswordConfirm ? <IconEyeOff /> : <IconEye />}
              </button>
            </div>
          </div>

          <div className="signup-field signup-field--agreements" role="group" aria-labelledby="signup-agreements-label">
            <p id="signup-agreements-label" className="signup-label">
              약관 동의
            </p>
            <div className="signup-agreements">
              <label className="signup-check signup-check--master">
                <input
                  type="checkbox"
                  checked={agreeAllChecked}
                  onChange={(e) => toggleAgreeAll(e.target.checked)}
                />
                <span>전체 동의</span>
              </label>

              <div className="signup-agreements-list">
                <div className="signup-agree-row">
                  <label className="signup-check">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                    />
                    <span>이용약관 동의 (필수)</span>
                  </label>
                  <button
                    type="button"
                    className="signup-view-link"
                    onClick={() =>
                      window.alert(
                        '이용약관 샘플입니다. 실제 서비스에서는 별도 페이지로 연결하세요.',
                      )
                    }
                  >
                    보기
                  </button>
                </div>
                <div className="signup-agree-row">
                  <label className="signup-check">
                    <input
                      type="checkbox"
                      checked={agreePrivacy}
                      onChange={(e) => setAgreePrivacy(e.target.checked)}
                    />
                    <span>개인정보처리방침 동의 (필수)</span>
                  </label>
                  <button
                    type="button"
                    className="signup-view-link"
                    onClick={() =>
                      window.alert(
                        '개인정보처리방침 샘플입니다. 실제 서비스에서는 별도 페이지로 연결하세요.',
                      )
                    }
                  >
                    보기
                  </button>
                </div>
                <label className="signup-check signup-check--indent">
                  <input
                    type="checkbox"
                    checked={agreeMarketing}
                    onChange={(e) => setAgreeMarketing(e.target.checked)}
                  />
                  <span>마케팅 정보 수신 동의 (선택)</span>
                </label>
              </div>
            </div>
          </div>

          {message ? (
            <p
              className={
                message.type === 'ok' ? 'signup-feedback signup-feedback--ok' : 'signup-feedback signup-feedback--err'
              }
              role="alert"
            >
              {message.text}
            </p>
          ) : null}

          <button type="submit" className="signup-submit" disabled={submitting}>
            {submitting ? '저장 중…' : '회원가입하기'}
          </button>
        </form>
      </div>
    </div>
  )
}
