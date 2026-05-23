import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listProducts, type Product } from '@/api/products'
import Pagination from '@/components/Pagination'

export default function AdminProductListPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    listProducts({ page })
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
  }, [page])

  return (
    <section className="admin-products-panel">
      <div className="admin-products-panel-head">
        <h2>상품 목록</h2>
        <Link to="/admin" className="admin-products-back">
          관리자 대시보드
        </Link>
      </div>

      {loading ? (
        <p className="admin-products-muted">불러오는 중…</p>
      ) : products.length === 0 ? (
        <div className="admin-products-empty">
          <p>등록된 상품이 없습니다.</p>
          <Link to="/admin/products/new" className="admin-products-empty-link">
            첫 상품 등록하기
          </Link>
        </div>
      ) : (
        <>
          <ul className="admin-products-list">
            {products.map((product) => (
              <li key={product._id} className="admin-products-list-item">
                <img src={product.image} alt="" className="admin-products-list-thumb" />
                <div className="admin-products-list-body">
                  <p className="admin-products-list-sku">{product.sku}</p>
                  <p className="admin-products-list-name">{product.name}</p>
                  <p className="admin-products-list-meta">
                    {product.category} · {product.price.toLocaleString()}원
                  </p>
                </div>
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
    </section>
  )
}
