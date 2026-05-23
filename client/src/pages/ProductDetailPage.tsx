import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getProduct, type Product } from '@/api/products'
import Navbar from '@/components/Navbar'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import './ProductDetailPage.css'

function formatPrice(price: number) {
  return `${price.toLocaleString()}원`
}

export default function ProductDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { addItem } = useCart()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    if (!id) {
      setProduct(null)
      setLoading(false)
      return
    }

    getProduct(id)
      .then((data) => {
        if (!cancelled) setProduct(data)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) {
    return (
      <div className="product-detail-page">
        <Navbar />
        <main className="product-detail-state">상품 정보를 불러오는 중…</main>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="product-detail-page">
        <Navbar />
        <main className="product-detail-state">
          <p>상품을 찾을 수 없습니다.</p>
          <Link to="/" className="product-detail-back">
            홈으로 돌아가기
          </Link>
        </main>
      </div>
    )
  }

  function handleAddToCart() {
    if (!product) return
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    addItem(product, quantity)
    navigate('/cart')
  }

  function decreaseQuantity() {
    setQuantity((current) => Math.max(1, current - 1))
  }

  function increaseQuantity() {
    setQuantity((current) => Math.min(10, current + 1))
  }

  return (
    <div className="product-detail-page">
      <Navbar />

      <main className="product-detail-main">
        <nav className="product-detail-breadcrumb" aria-label="상품 경로">
          <Link to="/">홈</Link>
          <span>/</span>
          <Link to="/#products">상품</Link>
          <span>/</span>
          <strong>{product.name}</strong>
        </nav>

        <section className="product-detail-layout">
          <aside className="product-detail-thumbs" aria-label="상품 이미지 미리보기">
            <button type="button" className="product-detail-thumb product-detail-thumb--active">
              <img src={product.image} alt="" />
            </button>
          </aside>

          <div className="product-detail-image">
            <img src={product.image} alt={product.name} />
          </div>

          <section className="product-detail-info" aria-labelledby="product-detail-title">
            <p className="product-detail-brand">CIDER</p>
            <h1 id="product-detail-title">{product.name}</h1>
            <p className="product-detail-sku">SKU: {product.sku}</p>

            <div className="product-detail-price-row">
              <strong>{formatPrice(product.price)}</strong>
              <span>무료배송</span>
            </div>

            <div className="product-detail-option">
              <p className="product-detail-option-label">카테고리</p>
              <span className="product-detail-category">{product.category}</span>
            </div>

            <div className="product-detail-option">
              <p className="product-detail-option-label">수량</p>
              <div className="product-detail-quantity">
                <button
                  type="button"
                  onClick={decreaseQuantity}
                  disabled={quantity <= 1}
                  aria-label="수량 감소"
                >
                  -
                </button>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={quantity}
                  onChange={(e) => {
                    const next = Number(e.target.value)
                    if (!Number.isFinite(next)) return
                    setQuantity(Math.min(10, Math.max(1, Math.floor(next))))
                  }}
                  aria-label="상품 수량"
                />
                <button
                  type="button"
                  onClick={increaseQuantity}
                  disabled={quantity >= 10}
                  aria-label="수량 증가"
                >
                  +
                </button>
              </div>
            </div>

            <div className="product-detail-desc">
              <h2>상품 설명</h2>
              <p>{product.description || '등록된 상품 설명이 없습니다.'}</p>
            </div>

            <div className="product-detail-benefits">
              <div>
                <strong>배송지</strong>
                <span>South Korea</span>
              </div>
              <div>
                <strong>무료 배송</strong>
                <span>주문 후 2-5일 내 출고됩니다.</span>
              </div>
              <div>
                <strong>안심 결제</strong>
                <span>카드 및 간편 결제를 지원합니다.</span>
              </div>
            </div>

            <div className="product-detail-actions">
              <button type="button" className="product-detail-cart" onClick={handleAddToCart}>
                장바구니 담기
              </button>
              <button type="button" className="product-detail-like" aria-label="찜하기">
                ♡
              </button>
            </div>
          </section>
        </section>
      </main>
    </div>
  )
}
