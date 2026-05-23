import { useMemo, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import * as PortOne from '@portone/browser-sdk/v2'
import { createOrder, type Order } from '@/api/orders'
import Navbar from '@/components/Navbar'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import './CheckoutPage.css'

const CHECKOUT_SELECTED_IDS_KEY = 'checkout_selected_cart_ids'
const FREE_SHIPPING_THRESHOLD = 12918
const SHIPPING_FEE = 5000
/** 포트원 V2 콘솔 채널 이름 */
const PORTONE_CHANNEL_NAME = '쇼핑몰데모'
const PORTONE_INICIS_MID =
  import.meta.env.VITE_PORTONE_INICIS_MID?.trim() || 'INIpayTest'

function formatPrice(price: number) {
  return `${price.toLocaleString()}원`
}

function getPortoneV2Config() {
  return {
    storeId: import.meta.env.VITE_PORTONE_STORE_ID?.trim() || '',
    channelKey: import.meta.env.VITE_PORTONE_CHANNEL_KEY?.trim() || '',
  }
}

function normalizeBuyerTel(phone: string): string {
  const trimmed = phone.trim()
  if (!trimmed) return ''
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length >= 10 && digits.length <= 11) {
    if (digits.length === 11) {
      return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
    }
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`
  }
  return trimmed
}

function readSelectedIds() {
  try {
    const raw = sessionStorage.getItem(CHECKOUT_SELECTED_IDS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as string[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function CheckoutPage() {
  const { isAuthenticated, isReady, token, user } = useAuth()
  const { items, removeItem } = useCart()
  const [selectedIds] = useState(readSelectedIds)
  const [receiverName, setReceiverName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [postalCode, setPostalCode] = useState('')
  const [address1, setAddress1] = useState(user?.address ?? '')
  const [address2, setAddress2] = useState('')
  const [memo, setMemo] = useState('')
  const paymentMethod = 'card'
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null)

  const checkoutItems = useMemo(() => {
    const ids = selectedIds.length > 0 ? selectedIds : items.map((item) => item.productId)
    return items.filter((item) => ids.includes(item.productId))
  }, [items, selectedIds])

  const subtotal = useMemo(
    () => checkoutItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [checkoutItems],
  )
  const totalQuantity = useMemo(
    () => checkoutItems.reduce((sum, item) => sum + item.quantity, 0),
    [checkoutItems],
  )
  const shippingFee = subtotal > 0 && subtotal < FREE_SHIPPING_THRESHOLD ? SHIPPING_FEE : 0
  const total = subtotal + shippingFee

  if (!isReady) return null
  if (!isAuthenticated) return <Navigate to="/login" replace />

  async function requestPayment(order: Order) {
    const { storeId, channelKey } = getPortoneV2Config()
    if (!storeId) {
      throw new Error(
        'VITE_PORTONE_STORE_ID가 없습니다. 포트원 콘솔 [결제 연동] → [연동 정보] 우측 상단 Store ID(store-로 시작)를 client/.env.development에 넣어 주세요.',
      )
    }
    if (!channelKey) {
      throw new Error(
        `VITE_PORTONE_CHANNEL_KEY가 없습니다. 포트원 채널 「${PORTONE_CHANNEL_NAME}」의 channelKey를 .env에 설정해 주세요.`,
      )
    }

    const buyerTel = normalizeBuyerTel(phone)
    if (!buyerTel) {
      throw new Error('KG이니시스 결제에는 연락처가 필수입니다.')
    }

    const orderName =
      checkoutItems.length === 1
        ? checkoutItems[0].name
        : `${checkoutItems[0].name} 외 ${checkoutItems.length - 1}건`

    const response = await PortOne.requestPayment({
      storeId,
      channelKey,
      paymentId: order.orderNumber,
      orderName,
      totalAmount: order.totalAmount,
      currency: 'KRW',
      payMethod: 'CARD',
      customer: {
        fullName: receiverName.trim(),
        phoneNumber: buyerTel,
        email: user?.email?.trim() || undefined,
      },
    })

    if (!response) {
      return { success: false, error_msg: '결제가 취소되었습니다.' }
    }
    if (response.code) {
      return {
        success: false,
        error_msg: response.message || response.pgMessage || '결제에 실패했습니다.',
      }
    }
    return { success: true }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (!token) {
      setError('로그인이 필요합니다.')
      return
    }
    if (checkoutItems.length === 0) {
      setError('주문할 상품이 없습니다.')
      return
    }
    if (!receiverName.trim() || !phone.trim() || !address1.trim()) {
      setError('수령인, 연락처, 주소를 입력해 주세요.')
      return
    }

    setSubmitting(true)
    try {
      const result = await createOrder(token, {
        items: checkoutItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        shippingAddress: {
          receiverName: receiverName.trim(),
          phone: phone.trim(),
          postalCode: postalCode.trim() || undefined,
          address1: address1.trim(),
          address2: address2.trim() || undefined,
        },
        paymentMethod,
        memo: memo.trim() || undefined,
      })

      if (result.ok === false) {
        setError(result.error)
        return
      }

      const payment = await requestPayment(result.order)
      if (!payment.success) {
        setError(payment.error_msg || '결제가 완료되지 않았습니다.')
        return
      }

      checkoutItems.forEach((item) => removeItem(item.productId))
      sessionStorage.removeItem(CHECKOUT_SELECTED_IDS_KEY)
      setCreatedOrder(result.order)
    } catch (err) {
      setError(err instanceof Error ? err.message : '결제를 진행할 수 없습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  if (createdOrder) {
    return (
      <div className="checkout-page">
        <Navbar />
        <main className="checkout-main">
          <section className="checkout-complete">
            <h1>주문이 완료되었습니다.</h1>
            <p>주문번호: {createdOrder.orderNumber}</p>
            <p>결제 완료 금액: {formatPrice(createdOrder.totalAmount)}</p>
            <div className="checkout-complete-actions">
              <Link to="/orders" className="checkout-secondary-link">
                주문 목록 보기
              </Link>
              <Link to="/" className="checkout-primary-link">
                쇼핑 계속하기
              </Link>
            </div>
          </section>
        </main>
      </div>
    )
  }

  return (
    <div className="checkout-page">
      <Navbar />

      <main className="checkout-main">
        <nav className="checkout-steps" aria-label="주문 단계">
          <Link to="/cart">장바구니</Link>
          <span>&gt;</span>
          <strong>주문</strong>
          <span>&gt;</span>
          <span>결제</span>
          <span>&gt;</span>
          <span>주문 완료</span>
        </nav>

        <form className="checkout-layout" onSubmit={handleSubmit}>
          <section className="checkout-content">
            <section className="checkout-card">
              <h1>배송지</h1>
              <div className="checkout-alert">
                배송 정보를 정확히 입력해 주세요. 입력한 주소로 주문 상품이 배송됩니다.
              </div>
              <div className="checkout-field-grid">
                <label className="checkout-field">
                  <span>수령인 이름</span>
                  <input
                    value={receiverName}
                    onChange={(e) => setReceiverName(e.target.value)}
                    placeholder="이름"
                  />
                </label>
                <label className="checkout-field">
                  <span>연락처</span>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="010-1234-5678"
                  />
                </label>
                <label className="checkout-field">
                  <span>우편번호</span>
                  <input
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="선택 입력"
                  />
                </label>
                <label className="checkout-field checkout-field--wide">
                  <span>주소</span>
                  <input
                    value={address1}
                    onChange={(e) => setAddress1(e.target.value)}
                    placeholder="기본 주소"
                  />
                </label>
                <label className="checkout-field checkout-field--wide">
                  <span>상세 주소</span>
                  <input
                    value={address2}
                    onChange={(e) => setAddress2(e.target.value)}
                    placeholder="아파트, 동/호수 등"
                  />
                </label>
                <label className="checkout-field checkout-field--wide">
                  <span>배송 메모</span>
                  <textarea
                    value={memo}
                    onChange={(e) => setMemo(e.target.value)}
                    placeholder="문 앞에 놓아주세요"
                    rows={3}
                  />
                </label>
              </div>
            </section>

            <section className="checkout-card">
              <div className="checkout-card-head">
                <h2>주문 상품</h2>
                <span>총 {totalQuantity}개</span>
              </div>
              {checkoutItems.length === 0 ? (
                <p className="checkout-muted">주문할 상품이 없습니다.</p>
              ) : (
                <ul className="checkout-items">
                  {checkoutItems.map((item) => (
                    <li key={item.productId}>
                      <img src={item.image} alt="" />
                      <div>
                        <strong>{item.name}</strong>
                        <p>
                          {item.category} · Qty {item.quantity}
                        </p>
                        <span>{formatPrice(item.price * item.quantity)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="checkout-card">
              <h2>결제 수단</h2>
              <p className="checkout-muted">
                포트원 V2 · 채널 「{PORTONE_CHANNEL_NAME}」 · KG이니시스 inicis_v2 ({PORTONE_INICIS_MID})
                · 신용/체크 카드
              </p>
              <input type="hidden" name="paymentMethod" value="card" />
            </section>
          </section>

          <aside className="checkout-summary">
            <h2>주문 요약</h2>
            <div className="checkout-summary-images">
              {checkoutItems.map((item) => (
                <img key={item.productId} src={item.image} alt="" />
              ))}
            </div>
            <dl>
              <div>
                <dt>소매 가격:</dt>
                <dd>{formatPrice(subtotal)}</dd>
              </div>
              <div>
                <dt>배송비:</dt>
                <dd>{shippingFee === 0 ? '무료' : formatPrice(shippingFee)}</dd>
              </div>
              <div className="checkout-summary-total">
                <dt>주문합계:</dt>
                <dd>{formatPrice(total)}</dd>
              </div>
            </dl>
            {error ? <p className="checkout-error">{error}</p> : null}
            <button
              type="submit"
              className="checkout-submit"
              disabled={submitting || checkoutItems.length === 0}
            >
              {submitting ? '결제 준비 중…' : '계속'}
            </button>
            <p className="checkout-help">
              포트원 V2 SDK로 결제합니다(pg/html5_inicis 미사용). Store ID·channelKey는 .env에
              설정합니다.
            </p>
          </aside>
        </form>
      </main>
    </div>
  )
}
