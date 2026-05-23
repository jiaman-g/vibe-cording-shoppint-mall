import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listProducts, PRODUCT_CATEGORIES, type Product } from '@/api/products'
import Pagination from '@/components/Pagination'
import Navbar from '@/components/Navbar'
import { useAuth } from '@/context/AuthContext'
import './HomePage.css'

const ALL_CATEGORY = '전체'

function formatPrice(price: number) {
  return `${price.toLocaleString()}원`
}

export default function HomePage() {
  const { isAuthenticated, isReady } = useAuth()
  const [products, setProducts] = useState<Product[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORY)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    const category = selectedCategory === ALL_CATEGORY ? undefined : selectedCategory
    listProducts({ category, page })
      .then((data) => {
        if (!cancelled) {
          setProducts(data.items)
          setTotalPages(data.totalPages)
          setTotal(data.total)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedCategory, page])

  function handleCategoryChange(cat: string) {
    setSelectedCategory(cat)
    setPage(1)
  }

  const categories = [ALL_CATEGORY, ...PRODUCT_CATEGORIES]

  return (
    <div className="home-page">
      <Navbar />

      <main>
        <section className="home-hero">
          <div className="home-hero-inner">
            <p className="home-hero-eyebrow">2026 SPRING COLLECTION</p>
            <h1 className="home-hero-title">
              스타일을 완성하는
              <br />
              쇼핑몰 데모
            </h1>
            <p className="home-hero-desc">
              트렌디한 아이템을 한곳에서 만나보세요.
              {!isReady
                ? ''
                : isAuthenticated
                  ? ' 로그인된 상태로 쇼핑을 이어가세요.'
                  : ' 로그인 후 더 많은 혜택을 받아보세요.'}
            </p>
            <div className="home-hero-actions">
              <a href="#products" className="home-cta home-cta--primary">
                쇼핑 시작하기
              </a>
              {!isAuthenticated && isReady ? (
                <Link to="/signup" className="home-cta home-cta--secondary">
                  회원가입
                </Link>
              ) : null}
            </div>
          </div>
        </section>

        <section className="home-categories" aria-label="카테고리">
          <div className="home-section-inner">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`home-category-chip${selectedCategory === cat ? ' home-category-chip--active' : ''}`}
                onClick={() => handleCategoryChange(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        <section id="products" className="home-products">
          <div className="home-section-inner">
            <div className="home-section-head">
              <h2>상품</h2>
              <p>
                {selectedCategory === ALL_CATEGORY
                  ? '등록된 전체 상품'
                  : `${selectedCategory} 카테고리`}
                {total > 0 ? ` · 총 ${total}개` : ''}
              </p>
            </div>

            {loading ? (
              <p className="home-products-status">상품을 불러오는 중…</p>
            ) : products.length === 0 ? (
              <p className="home-products-status">등록된 상품이 없습니다.</p>
            ) : (
              <>
                <ul className="home-product-grid">
                  {products.map((product) => (
                    <li key={product._id}>
                      <Link to={`/products/${product._id}`} className="home-product-card">
                        <div className="home-product-thumb">
                          <img src={product.image} alt={product.name} loading="lazy" />
                        </div>
                        <span className="home-product-tag">{product.category}</span>
                        <p className="home-product-sku">{product.sku}</p>
                        <h3 className="home-product-name">{product.name}</h3>
                        <p className="home-product-price">{formatPrice(product.price)}</p>
                        {product.description ? (
                          <p className="home-product-desc">{product.description}</p>
                        ) : null}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  total={total}
                  onPageChange={setPage}
                />
              </>
            )}
          </div>
        </section>

        <section className="home-banner">
          <div className="home-section-inner home-banner-inner">
            <h2>회원 전용 혜택</h2>
            <p>가입하고 첫 구매 10% 할인 쿠폰을 받아보세요.</p>
            {!isAuthenticated && isReady ? (
              <Link to="/signup" className="home-cta home-cta--primary">
                지금 가입하기
              </Link>
            ) : (
              <a href="#products" className="home-cta home-cta--primary">
                상품 보러가기
              </a>
            )}
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-section-inner">
          <p>© 2026 쇼핑몰 데모. Vibe Coding Study.</p>
        </div>
      </footer>
    </div>
  )
}
