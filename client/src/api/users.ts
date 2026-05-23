import { apiBase } from '@/config/env'

export type RegisterUserPayload = {
  email: string
  name: string
  password: string
  user_type: 'customer' | 'admin'
  phone?: string
  address?: string
}

export type RegisterUserResult =
  | { ok: true; status: number; user: Record<string, unknown> }
  | { ok: false; status: number; error: string }

/**
 * POST /users — MongoDB에 유저 문서를 생성합니다. (개발: Vite가 `/api` → 서버로 프록시)
 */
export async function registerUser(payload: RegisterUserPayload): Promise<RegisterUserResult> {
  const res = await fetch(`${apiBase}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown> & {
    error?: string
  }

  if (!res.ok) {
    const fromBody =
      typeof data.error === 'string' && data.error.trim() !== '' ? data.error : null

    let error =
      fromBody ?? `요청 실패 (${res.status})`

    if (res.status === 502 || res.status === 503 || res.status === 504) {
      error =
        '백엔드에 연결되지 않았습니다. `server` 폴더에서 서버를 실행했는지(포트 5000), MongoDB가 켜져 있는지 확인한 뒤 프론트 개발 서버를 다시 시작해 보세요.'
    }

    return {
      ok: false as const,
      status: res.status,
      error,
    }
  }

  return { ok: true as const, status: res.status, user: data }
}
