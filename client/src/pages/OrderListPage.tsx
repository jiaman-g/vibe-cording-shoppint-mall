import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { fetchMyOrders, type Order } from '@/api/orders'
import { useAuth } from '@/context/AuthContext'
import {
  getOrderDisplayStatus,
  matchesOrderStatusFilter,
  ORDER_STATUS_LABEL,
  ORDER_STATUS_TABS,
  type OrderDisplayStatus,
} from '@/lib/orderStatus'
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

function formatEstimatedArrival(value?: string) {
  if (!value) return '예상 도착일: 확인 중'
  const base = new Date(value)
  if (Number.isNaN(base.getTime())) return '예상 도착일: 확인 중'
  const start = new Date(base)
  const end = new Date(base)
  start.setDate(start.getDate() + 3)
  end.setDate(end.getDate() + 5)
  const monthDay = (d: Date) =>
    d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
  return `예상 도착일: ${monthDay(start)} - ${monthDay(end)}, ${end.getFullYear()}`
}


function IconBack() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M15 18l-6-6 6-6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconEye() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  )
}

function IconPackage() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 22V12M12 12 2 7l10-5 10 5-10 5Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M2 7v10l10 5 10-5V7" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
    </svg>
  )
}

export default function OrderListPage() {
  const navigate = useNavigate()
  const { isAuthenticated, isReady, token } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeFilter, setActiveFilter] = useState<OrderDisplayStatus>('confirmed')

  useEffect(() => {
    if (!token) return

    let cancelled = false
    setLoading(true)
    setError(null)

    fetchMyOrders(token).then((result) => {
      if (cancelled) return
      if (result.ok === false) {
        setError(result.error)
        setOrders([])
      } else {
        setOrders(result.items)
      }
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [token])

  const counts = useMemo(() => {
    const map = Object.fromEntries(ORDER_STATUS_TABS.map((tab) => [tab.id, 0])) as Record<
      OrderDisplayStatus,
      number
    >
    for (const order of orders) {
      map.all += 1
      map[getOrderDisplayStatus(order)] += 1
    }
    return map
  }, [orders])

  const filteredOrders = useMemo(
    () => orders.filter((order) => matchesOrderStatusFilter(order, activeFilter)),
    [orders, activeFilter],
  )

  if (!isReady) return null
  if (!isAuthenticated) return <Navigate to="/login" replace />

  return (
    <div className="order-history-page">
      <main className="order-history-main">
        <header className="order-history-top">
          <button
            type="button"
            className="order-history-back"
            onClick={() => navigate(-1)}
            aria-label="뒤로 가기"
          >
            <IconBack />
            <span>주문 내역</span>
          </button>
        </header>

        <div className="order-history-filters" role="tablist" aria-label="주문 상태">
          {ORDER_STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeFilter === tab.id}
              className={
                activeFilter === tab.id
                  ? 'order-history-filter order-history-filter--active'
                  : 'order-history-filter'
              }
              onClick={() => setActiveFilter(tab.id)}
            >
              {tab.label}
              {counts[tab.id] > 0 ? ` ${counts[tab.id]}` : ''}
            </button>
          ))}
        </div>

        {loading ? <p className="order-history-muted">불러오는 중…</p> : null}
        {error ? <p className="order-history-error">{error}</p> : null}

        {!loading && !error && filteredOrders.length === 0 ? (
          <p className="order-history-muted">해당 상태의 주문이 없습니다.</p>
        ) : null}

        {!loading && !error && filteredOrders.length > 0 ? (
          <ul className="order-history-list">
            {filteredOrders.map((order) => {
              const display = getOrderDisplayStatus(order)
              const firstItem = order.items?.[0]
              const showTracking = display === 'shipped' || display === 'delivered'

              return (
                <li key={order._id} className="order-history-card">
                  <div className="order-history-card-head">
                    <div>
                      <h2 className="order-history-order-no">주문 #{order.orderNumber}</h2>
                      <p className="order-history-date">주문일: {formatOrderDate(order.createdAt)}</p>
                    </div>
                    <span className={`order-history-badge order-history-badge--${display}`}>
                      {ORDER_STATUS_LABEL[display]}
                    </span>
                  </div>

                  {firstItem ? (
                    <div className="order-history-product">
                      <img src={firstItem.image} alt="" className="order-history-thumb" />
                      <div className="order-history-product-body">
                        <p className="order-history-product-name">{firstItem.name}</p>
                        {firstItem.category ? (
                          <p className="order-history-product-meta">카테고리: {firstItem.category}</p>
                        ) : null}
                        <p className="order-history-product-meta">수량: {firstItem.quantity}</p>
                        <p className="order-history-product-price">
                          {formatPrice(firstItem.price ?? firstItem.lineTotal)}
                        </p>
                      </div>
                    </div>
                  ) : null}

                  {order.items && order.items.length > 1 ? (
                    <p className="order-history-more">
                      외 {order.items.length - 1}개 상품
                    </p>
                  ) : null}

                  <div className="order-history-delivery">
                    <p className="order-history-eta">{formatEstimatedArrival(order.createdAt)}</p>
                  </div>

                  <div className="order-history-footer">
                    <div className="order-history-actions">
                      <Link to={`/orders/${order._id}`} className="order-history-action">
                        <IconEye />
                        주문 상세보기
                      </Link>
                      {showTracking ? (
                        <button type="button" className="order-history-action">
                          <IconPackage />
                          배송 추적
                        </button>
                      ) : null}
                    </div>
                    <div className="order-history-total">
                      <span className="order-history-tax">세금 포함</span>
                      <strong>{formatPrice(order.totalAmount)}</strong>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : null}
      </main>
    </div>
  )
}
