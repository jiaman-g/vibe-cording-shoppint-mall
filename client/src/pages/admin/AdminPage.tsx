import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { listAllProducts, PRODUCT_CATEGORIES, type Product } from '@/api/products'
import {
  IconCart,
  IconChart,
  IconEye,
  IconPackage,
  IconPlus,
  IconUser,
} from '@/components/admin/AdminIcons'
import './AdminPage.css'

function formatPrice(price: number) {
  return `${price.toLocaleString()}원`
}

function formatDate(iso?: string) {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('ko-KR')
}

export default function AdminPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    listAllProducts()
      .then((data) => {
        if (!cancelled) setProducts(data)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = Object.fromEntries(
      PRODUCT_CATEGORIES.map((c) => [c, 0]),
    )
    for (const p of products) {
      if (p.category in counts) counts[p.category] += 1
    }
    return counts
  }, [products])

  const stats = [
    { label: '총 상품', value: String(products.length), icon: IconPackage, tone: 'green' },
    ...PRODUCT_CATEGORIES.map((category) => ({
      label: category,
      value: String(categoryCounts[category] ?? 0),
      icon: IconPackage,
      tone: 'blue' as const,
    })),
  ]

  const recentProducts = useMemo(
    () =>
      [...products]
        .sort((a, b) => {
          const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0
          const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0
          return tb - ta
        })
        .slice(0, 5),
    [products],
  )

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div className="admin-header-inner">
          <div className="admin-brand">
            <Link to="/" className="admin-logo">
              CIDER
            </Link>
            <span className="admin-badge">ADMIN</span>
          </div>
          <Link to="/" className="admin-mall-link">
            쇼핑몰로 돌아가기
          </Link>
        </div>
      </header>

      <main className="admin-main">
        <section className="admin-intro">
          <h1>관리자 대시보드</h1>
          <p>CIDER 쇼핑몰 관리 시스템에 오신 것을 환영합니다.</p>
        </section>

        <section className="admin-stats" aria-label="상품 통계">
          {loading ? (
            <p className="admin-stats-loading">통계 불러오는 중…</p>
          ) : (
            stats.map((stat) => {
              const Icon = stat.icon
              return (
                <article key={stat.label} className="admin-stat-card">
                  <div className="admin-stat-body">
                    <p className="admin-stat-label">{stat.label}</p>
                    <p className="admin-stat-value">{stat.value}</p>
                  </div>
                  <div className={`admin-stat-icon admin-stat-icon--${stat.tone}`}>
                    <Icon />
                  </div>
                </article>
              )
            })
          )}
        </section>

        <section className="admin-content-grid">
          <article className="admin-card admin-card--actions">
            <h2>빠른 작업</h2>
            <div className="admin-actions">
              <Link to="/admin/products/new" className="admin-action admin-action--primary">
                <IconPlus />
                새 상품 등록
              </Link>
              <Link to="/admin/products" className="admin-action">
                <IconEye />
                상품 목록
              </Link>
              <button type="button" className="admin-action admin-action--muted" disabled>
                <IconChart />
                매출 분석
              </button>
              <Link to="/admin/orders" className="admin-action">
                <IconCart />
                주문 관리
              </Link>
              <button type="button" className="admin-action admin-action--muted" disabled>
                <IconUser />
                고객 관리
              </button>
            </div>
          </article>

          <article className="admin-card admin-card--orders">
            <div className="admin-card-head">
              <h2>최근 등록 상품</h2>
              <Link to="/admin/products" className="admin-view-all">
                전체보기
              </Link>
            </div>
            {loading ? (
              <p className="admin-products-muted">불러오는 중…</p>
            ) : recentProducts.length === 0 ? (
              <p className="admin-products-muted">등록된 상품이 없습니다.</p>
            ) : (
              <ul className="admin-order-list">
                {recentProducts.map((product) => (
                  <li key={product._id} className="admin-order-item admin-order-item--product">
                    <img
                      src={product.image}
                      alt=""
                      className="admin-recent-product-thumb"
                    />
                    <div className="admin-order-info">
                      <p className="admin-order-id">{product.sku}</p>
                      <p className="admin-order-customer">{product.name}</p>
                      <p className="admin-order-date">{formatDate(product.createdAt)}</p>
                    </div>
                    <div className="admin-order-meta">
                      <span className="admin-status admin-status--completed">
                        {product.category}
                      </span>
                      <p className="admin-order-price">{formatPrice(product.price)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </section>

        <section className="admin-content-grid admin-content-grid--bottom">
          <Link to="/admin/products" className="admin-card admin-card--feature admin-card--link">
            <div className="admin-feature-icon admin-feature-icon--product">
              <IconPackage />
            </div>
            <h2>상품 관리</h2>
            <p>상품 등록, 수정, 삭제 및 재고 관리</p>
          </Link>

          <Link to="/admin/orders" className="admin-card admin-card--feature admin-card--link">
            <div className="admin-feature-icon admin-feature-icon--order">
              <IconCart />
            </div>
            <h2>주문 관리</h2>
            <p>주문 조회, 배송 처리 및 취소</p>
          </Link>
        </section>
      </main>
    </div>
  )
}
