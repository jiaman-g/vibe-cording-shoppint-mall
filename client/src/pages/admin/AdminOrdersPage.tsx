import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchAdminOrders, patchOrder, type Order, type OrderUser } from '@/api/orders'
import {
  IconArrowLeft,
  IconClock,
  IconEye,
  IconFilter,
  IconSearch,
  IconTruck,
} from '@/components/admin/AdminIcons'
import { useAuth } from '@/context/AuthContext'
import {
  buildPatchForDisplayStatus,
  getOrderDisplayStatus,
  matchesOrderStatusFilter,
  ORDER_STATUS_LABEL,
  ORDER_STATUS_SELECT_OPTIONS,
  ORDER_STATUS_TABS,
  type OrderDisplayStatus,
} from '@/lib/orderStatus'
import './AdminOrdersPage.css'

function formatPrice(price: number) {
  return `₩${price.toLocaleString()}`
}

function formatOrderDate(value?: string) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

function getOrderUser(order: Order): OrderUser | null {
  if (!order.user || typeof order.user === 'string') return null
  return order.user
}

function formatAddress(order: Order) {
  const addr = order.shippingAddress
  if (!addr) return '-'
  return [addr.address1, addr.address2].filter(Boolean).join(' ')
}

export default function AdminOrdersPage() {
  const { token } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<OrderDisplayStatus>('all')
  const [detailOrder, setDetailOrder] = useState<Order | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const loadOrders = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    const result = await fetchAdminOrders(token, { limit: 200 })
    if (result.ok === false) {
      setError(result.error)
      setOrders([])
    } else {
      setOrders(result.items)
    }
    setLoading(false)
  }, [token])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  const counts = useMemo(() => {
    const map = Object.fromEntries(ORDER_STATUS_TABS.map((tab) => [tab.id, 0])) as Record<
      OrderDisplayStatus,
      number
    >
    for (const order of orders) {
      map.all += 1
      const display = getOrderDisplayStatus(order)
      map[display] += 1
    }
    return map
  }, [orders])

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orders.filter((order) => {
      if (!matchesOrderStatusFilter(order, activeFilter)) return false
      if (!q) return true
      const user = getOrderUser(order)
      const haystack = [
        order.orderNumber,
        user?.name,
        user?.email,
        order.shippingAddress?.receiverName,
        order.shippingAddress?.phone,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [orders, activeFilter, search])

  async function handleStatusChange(order: Order, nextStatus: OrderDisplayStatus) {
    if (!token || nextStatus === 'all') return
    const patch = buildPatchForDisplayStatus(nextStatus, order)
    if (!patch) return

    setUpdatingId(order._id)
    setError(null)
    const result = await patchOrder(token, order._id, patch)
    setUpdatingId(null)

    if (result.ok === false) {
      setError(result.error)
      return
    }

    setOrders((prev) => prev.map((o) => (o._id === order._id ? result.order : o)))
    if (detailOrder?._id === order._id) setDetailOrder(result.order)
  }

  return (
    <div className="admin-orders-page">
      <header className="admin-orders-top">
        <div className="admin-orders-top-inner">
          <Link to="/admin" className="admin-orders-back">
            <IconArrowLeft />
            <span>주문 관리</span>
          </Link>
        </div>
      </header>

      <main className="admin-orders-main">
        <div className="admin-orders-toolbar">
          <label className="admin-orders-search">
            <IconSearch />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="주문번호 또는 고객명으로 검색..."
            />
          </label>
          <button type="button" className="admin-orders-filter-btn" aria-label="필터">
            <IconFilter />
            필터
          </button>
        </div>

        <div className="admin-orders-filters" role="tablist" aria-label="주문 상태">
          {ORDER_STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeFilter === tab.id}
              className={
                activeFilter === tab.id
                  ? 'admin-orders-filter-pill admin-orders-filter-pill--active'
                  : 'admin-orders-filter-pill'
              }
              onClick={() => setActiveFilter(tab.id)}
            >
              {tab.label}
              {counts[tab.id] > 0 ? ` ${counts[tab.id]}` : ''}
            </button>
          ))}
        </div>

        {error ? <p className="admin-orders-error">{error}</p> : null}
        {loading ? <p className="admin-orders-muted">주문 목록 불러오는 중…</p> : null}

        {!loading && filteredOrders.length === 0 ? (
          <p className="admin-orders-muted">표시할 주문이 없습니다.</p>
        ) : null}

        <ul className="admin-orders-list">
          {filteredOrders.map((order) => {
            const display = getOrderDisplayStatus(order)
            const user = getOrderUser(order)
            const customerName =
              user?.name ?? order.shippingAddress?.receiverName ?? '고객'
            const customerEmail = user?.email ?? '-'
            const customerPhone =
              user?.phone ?? order.shippingAddress?.phone ?? '-'
            const itemCount = order.items?.reduce((s, i) => s + i.quantity, 0) ?? 0
            const busy = updatingId === order._id
            const showTracking =
              (display === 'shipped' || display === 'shipping_start') && order.trackingNumber

            return (
              <li key={order._id} className="admin-orders-card">
                <div className="admin-orders-card-head">
                  <div className="admin-orders-card-title">
                    <span
                      className={`admin-orders-icon admin-orders-icon--${display}`}
                      aria-hidden
                    >
                      {display === 'shipped' ||
                      display === 'shipping_start' ||
                      display === 'delivered' ? (
                        <IconTruck />
                      ) : (
                        <IconClock />
                      )}
                    </span>
                    <div>
                      <strong>{order.orderNumber}</strong>
                      <p>
                        {customerName} · {formatOrderDate(order.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="admin-orders-card-meta">
                    <span className={`admin-orders-badge admin-orders-badge--${display}`}>
                      {ORDER_STATUS_LABEL[display]}
                    </span>
                    <strong className="admin-orders-price">
                      {formatPrice(order.totalAmount)}
                    </strong>
                    <button
                      type="button"
                      className="admin-orders-detail-btn"
                      onClick={() => setDetailOrder(order)}
                    >
                      <IconEye />
                      상세보기
                    </button>
                  </div>
                </div>

                <div className="admin-orders-card-grid">
                  <div>
                    <h3>고객 정보</h3>
                    <p>{customerEmail}</p>
                    <p>{customerPhone}</p>
                  </div>
                  <div>
                    <h3>주문 상품</h3>
                    <p>{itemCount}개 상품</p>
                  </div>
                  <div>
                    <h3>배송 주소</h3>
                    <p>{formatAddress(order)}</p>
                  </div>
                </div>

                {showTracking ? (
                  <div className="admin-orders-tracking">
                    추적번호: {order.trackingNumber}
                  </div>
                ) : null}

                <div className="admin-orders-card-footer">
                  <label className="admin-orders-status-select">
                    <span className="admin-orders-status-select-label">주문 상태</span>
                    <select
                      value={display}
                      disabled={busy}
                      onChange={(e) =>
                        handleStatusChange(order, e.target.value as OrderDisplayStatus)
                      }
                    >
                      {ORDER_STATUS_SELECT_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </li>
            )
          })}
        </ul>
      </main>

      {detailOrder ? (
        <div
          className="admin-orders-modal-backdrop"
          role="presentation"
          onClick={() => setDetailOrder(null)}
        >
          <div
            className="admin-orders-modal"
            role="dialog"
            aria-labelledby="admin-order-detail-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="admin-order-detail-title">주문 상세</h2>
            <p>
              <strong>{detailOrder.orderNumber}</strong>
            </p>
            <p>
              상태: {ORDER_STATUS_LABEL[getOrderDisplayStatus(detailOrder)]} (
              {detailOrder.status} / {detailOrder.paymentStatus})
            </p>
            <p>합계: {formatPrice(detailOrder.totalAmount)}</p>
            {detailOrder.trackingNumber ? (
              <p>추적번호: {detailOrder.trackingNumber}</p>
            ) : null}
            <ul className="admin-orders-modal-items">
              {detailOrder.items?.map((item, i) => (
                <li key={i}>
                  {item.name} × {item.quantity} — {formatPrice(item.lineTotal)}
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="admin-orders-btn admin-orders-btn--ghost"
              onClick={() => setDetailOrder(null)}
            >
              닫기
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
