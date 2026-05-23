import { apiBase } from '@/config/env'

export type LoginPayload = {
  email: string
  password: string
}

export type LoginSuccess = {
  ok: true
  status: number
  token: string
  user: Record<string, unknown>
  message: string
}

export type LoginFailure = {
  ok: false
  status: number
  error: string
}

export type LoginResult = LoginSuccess | LoginFailure

export async function loginUser(payload: LoginPayload): Promise<LoginResult> {
  const res = await fetch(`${apiBase}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: payload.email.trim(),
      password: payload.password,
    }),
  })

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown> & {
    error?: string
    token?: string
    message?: string
    user?: Record<string, unknown>
  }

  if (!res.ok) {
    const fromBody =
      typeof data.error === 'string' && data.error.trim() !== '' ? data.error : null

    let error = fromBody ?? `요청 실패 (${res.status})`

    if (res.status === 502 || res.status === 503 || res.status === 504) {
      error =
        '백엔드에 연결되지 않았습니다. 서버(포트 5000)와 MongoDB가 실행 중인지 확인해 주세요.'
    }

    return { ok: false as const, status: res.status, error }
  }

  const token = typeof data.token === 'string' ? data.token : ''
  if (!token) {
    return { ok: false as const, status: res.status, error: '토큰을 받지 못했습니다.' }
  }

  return {
    ok: true as const,
    status: res.status,
    token,
    user: (data.user as Record<string, unknown>) ?? {},
    message: typeof data.message === 'string' ? data.message : '로그인에 성공했습니다.',
  }
}

export const AUTH_TOKEN_KEY = 'auth_token'
export const AUTH_USER_KEY = 'auth_user'

export type AuthUser = {
  _id?: string
  email?: string
  name?: string
  user_type?: string
  phone?: string
  address?: string
}

export type StoredAuth = {
  token: string
  user: AuthUser
}

function readFromStorage(storage: Storage): StoredAuth | null {
  const token = storage.getItem(AUTH_TOKEN_KEY)
  const rawUser = storage.getItem(AUTH_USER_KEY)
  if (!token || !rawUser) return null
  try {
    const user = JSON.parse(rawUser) as AuthUser
    return { token, user }
  } catch {
    return null
  }
}

/** 새로고침 시 localStorage → sessionStorage 순으로 로그인 복원 */
export function loadStoredAuth(): StoredAuth | null {
  return readFromStorage(localStorage) ?? readFromStorage(sessionStorage)
}

export function saveAuthSession(token: string, user: AuthUser, persist: boolean) {
  const storage = persist ? localStorage : sessionStorage
  storage.setItem(AUTH_TOKEN_KEY, token)
  storage.setItem(AUTH_USER_KEY, JSON.stringify(user))
  if (!persist) {
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(AUTH_USER_KEY)
  } else {
    sessionStorage.removeItem(AUTH_TOKEN_KEY)
    sessionStorage.removeItem(AUTH_USER_KEY)
  }
}

export function clearAuthSession() {
  localStorage.removeItem(AUTH_TOKEN_KEY)
  localStorage.removeItem(AUTH_USER_KEY)
  sessionStorage.removeItem(AUTH_TOKEN_KEY)
  sessionStorage.removeItem(AUTH_USER_KEY)
}
