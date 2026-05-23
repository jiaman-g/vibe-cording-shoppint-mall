import { Navigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

/** 로그인한 사용자는 홈으로 보냄 (로그인·회원가입 페이지용) */
export default function GuestOnlyRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isReady } = useAuth()

  if (!isReady) {
    return null
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return children
}
