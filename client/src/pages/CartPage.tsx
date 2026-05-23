import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import Navbar from '@/components/Navbar'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import './CartPage.css'

const CHECKOUT_SELECTED_IDS_KEY = 'checkout_selected_cart_ids'
const FREE_SHIPPING_THRESHOLD = 12918
const SHIPPING_FEE = 5000

function formatPrice(price: number) {
  return `${price.toLocaleString()}원`
}

export default function CartPage() {
  const navigate = useNavigate()
  const { isAuthenticated, isReady } = useAuth()
  const { items, totalQuantity, updateQuantity, removeItem } = useCart()
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  useEffect(() => {
    setSelectedIds((current) => {
      const currentSet = new Set(current)
      const nextIds = items.map((item) => item.productId)
      const kept = nextIds.filter((id) => currentSet.has(id))
      const added = nextIds.filter((id) => !currentSet.has(id))
      return [...kept, ...added]
    })
  }, [items])

  const selectedItems = useMemo(
    () => items.filter((item) => selectedIds.includes(item.productId)),
    [items, selectedIds],
  )
  const selectedQuantity = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItems],
  )
  const selectedSubtotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedItems],
  )

  if (!isReady) return null
  if (!isAuthenticated) return <Navigate to="/login" replace />

  const allSelected = items.length > 0 && selectedIds.length === items.length
  const needsShipping = selectedSubtotal > 0 && selectedSubtotal < FREE_SHIPPING_THRESHOLD
  const shipping = needsShipping ? SHIPPING_FEE : 0
  const total = selectedSubtotal + shipping
  const moreForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - selectedSubtotal)

  function toggleAll() {
    setSelectedIds(allSelected ? [] : items.map((item) => item.productId))
  }

  function toggleItem(productId: string) {
    setSelectedIds((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    )
  }

  function handleCheckout() {
    if (selectedItems.length === 0) return
    sessionStorage.setItem(CHECKOUT_SELECTED_IDS_KEY, JSON.stringify(selectedIds))
    navigate('/checkout')
  }

  return (
    <div className="cart-page">
      <Navbar />

      <main className="cart-main">
        <nav className="cart-steps" aria-label="주문 단계">
          <strong>장바구니</strong>
          <span>&gt;</span>
          <span>주문</span>
          <span>&gt;</span>
          <span>결제</span>
          <span>&gt;</span>
          <Link to="/orders">주문 완료</Link>
        </nav>

        <section className="cart-layout">
          <div className="cart-content">
            {selectedItems.length > 0 ? (
              <div className="cart-notice">
                {needsShipping
                  ? `${formatPrice(moreForFreeShipping)} 더 구매하시면 무료 배송!`
                  : '무료 배송 조건을 달성했습니다.'}
              </div>
            ) : null}

            <div className="cart-list-card">
              <div className="cart-list-head">
                <label>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    disabled={items.length === 0}
                  />
                  모든 항목 ({totalQuantity})
                </label>
              </div>

              {items.length === 0 ? (
                <div className="cart-empty">
                  <p>장바구니에 담긴 상품이 없습니다.</p>
                  <Link to="/#products" className="cart-empty-link">
                    상품 보러가기
                  </Link>
                </div>
              ) : (
                <ul className="cart-items">
                  {items.map((item) => (
                    <li key={item.productId} className="cart-item">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.productId)}
                        onChange={() => toggleItem(item.productId)}
                        className="cart-item-check"
                        aria-label={`${item.name} 선택`}
                      />
                      <Link to={`/products/${item.productId}`} className="cart-item-image">
                        <img src={item.image} alt={item.name} />
                      </Link>
                      <div className="cart-item-info">
                        <Link to={`/products/${item.productId}`} className="cart-item-name">
                          {item.name}
                        </Link>
                        <p className="cart-item-option">
                          {item.category} · SKU {item.sku}
                        </p>
                        <p className="cart-item-price">{formatPrice(item.price)}</p>
                      </div>
                      <div className="cart-item-controls">
                        <select
                          value={item.quantity}
                          onChange={(e) =>
                            updateQuantity(item.productId, Number(e.target.value))
                          }
                          aria-label={`${item.name} 수량`}
                        >
                          {Array.from({ length: 10 }, (_, i) => i + 1).map((qty) => (
                            <option key={qty} value={qty}>
                              Qty: {qty}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId)}
                          className="cart-item-remove"
                        >
                          삭제
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <aside className="cart-summary" aria-label="주문 요약">
            <h2>주문 요약</h2>
            {selectedItems.length > 0 ? (
              <div className="cart-summary-thumbs" aria-label="선택된 상품 이미지">
                {selectedItems.map((item) => (
                  <img key={item.productId} src={item.image} alt="" />
                ))}
              </div>
            ) : (
              <p className="cart-summary-empty">선택된 상품이 없습니다.</p>
            )}
            <dl>
              <div>
                <dt>소매 가격:</dt>
                <dd>{formatPrice(selectedSubtotal)}</dd>
              </div>
              <div>
                <dt>배송비:</dt>
                <dd>{shipping === 0 ? '무료' : formatPrice(shipping)}</dd>
              </div>
              <div className="cart-summary-total">
                <dt>예상 가격:</dt>
                <dd>{formatPrice(total)}</dd>
              </div>
            </dl>
            <button
              type="button"
              className="cart-checkout"
              disabled={selectedItems.length === 0}
              onClick={handleCheckout}
            >
              결제하기 ({selectedQuantity})
            </button>
            <p className="cart-summary-help">다음 단계에서 쿠폰 코드와 포인트를 적용할 수 있습니다.</p>
          </aside>
        </section>
      </main>
    </div>
  )
}
