import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import './Navbar.css'

export default function Navbar() {
  const { isAuthenticated, isReady, user, logout } = useAuth()
  const { totalQuantity } = useCart()
  const isAdmin = user?.user_type === 'admin'

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-logo">
          쇼핑몰 데모
        </Link>

        <nav className="navbar-nav" aria-label="주요 메뉴">
          <Link to="/" className="navbar-link">
            홈
          </Link>
          <a href="#products" className="navbar-link">
            상품
          </a>
        </nav>

        <div className="navbar-actions">
          {!isReady ? (
            <span className="navbar-muted">…</span>
          ) : isAuthenticated && user ? (
            <>
              {isAdmin ? (
                <Link to="/admin" className="navbar-btn navbar-btn--admin">
                  어드민
                </Link>
              ) : null}
              <p className="navbar-welcome">
                <span className="navbar-welcome-name">{user.name ?? '회원'}</span>
                님 환영합니다
              </p>
              <Link to="/cart" className="navbar-cart" aria-label={`장바구니 ${totalQuantity}개`}>
                <span className="navbar-cart-icon" aria-hidden>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="9" cy="21" r="1" />
                    <circle cx="20" cy="21" r="1" />
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                  </svg>
                </span>
                {totalQuantity > 0 ? (
                  <span className="navbar-cart-count">{totalQuantity}</span>
                ) : null}
              </Link>
              <button type="button" className="navbar-btn navbar-btn--ghost" onClick={logout}>
                로그아웃
              </button>
            </>
          ) : (
            <Link to="/login" className="navbar-btn navbar-btn--primary">
              로그인
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
