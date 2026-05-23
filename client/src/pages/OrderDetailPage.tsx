import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { fetchOrderById, type Order } from '@/api/orders'
import { useAuth } from '@/context/AuthContext'
import './OrderListPage.css'

function formatPrice(price: number) {
  return `₩${price.toLocaleString()}`
}

function formatOrderDate(value?: string) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  const hours = date.getHours()
  const ampm = hours >= 12 ? '오후' : '오전'
  const hour12 = hours % 12 || 12
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${ampm} ${String(hour12).padStart(2, '0')}:${minutes}`
}

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { isAuthenticated, isReady, token } = useAuth()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token || !id) return

    let cancelled = false
    setLoading(true)
    fetchOrderById(token, id).then((result) => {
      if (cancelled) return
      if (result.ok === false) {
        setError(result.error)
        setOrder(null)
      } else {
        setOrder(result.order)
      }
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [token, id])

  if (!isReady) return null
  if (!isAuthenticated) return <Navigate to="/login" replace />

  return (
    <div className="order-history-page">
      <main className="order-history-main">
        <header className="order-history-top">
          <button
            type="button"
            className="order-history-back"
            onClick={() => navigate('/orders')}
            aria-label="주문 목록으로"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M15 18l-6-6 6-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>주문 상세</span>
          </button>
        </header>

        {loading ? <p className="order-history-muted">불러오는 중…</p> : null}
        {error ? <p className="order-history-error">{error}</p> : null}

        {order ? (
          <article className="order-history-card">
            <h2 className="order-history-order-no">주문 #{order.orderNumber}</h2>
            <p className="order-history-date">주문일: {formatOrderDate(order.createdAt)}</p>
            <p className="order-history-product-meta" style={{ marginTop: '1rem' }}>
              주문 상태: {order.status} · 결제: {order.paymentStatus}
            </p>
            <ul className="order-history-list" style={{ marginTop: '1rem' }}>
              {order.items?.map((item, index) => (
                <li key={index} className="order-history-product" style={{ listStyle: 'none' }}>
                  <img src={item.image} alt="" className="order-history-thumb" />
                  <div className="order-history-product-body">
                    <p className="order-history-product-name">{item.name}</p>
                    <p className="order-history-product-meta">수량: {item.quantity}</p>
                    <p className="order-history-product-price">{formatPrice(item.lineTotal)}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="order-history-total" style={{ marginTop: '1.25rem' }}>
              <span className="order-history-tax">세금 포함</span>
              <strong>{formatPrice(order.totalAmount)}</strong>
            </div>
          </article>
        ) : null}

        <p style={{ marginTop: '1.5rem', textAlign: 'center' }}>
          <Link to="/orders" className="order-history-action" style={{ display: 'inline-flex' }}>
            주문 목록으로
          </Link>
        </p>
      </main>
    </div>
  )
}
