import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CloudinaryImageUpload from '@/components/admin/CloudinaryImageUpload'
import {
  createProduct,
  PRODUCT_CATEGORIES,
  type ProductCategory,
} from '@/api/products'
import { useAuth } from '@/context/AuthContext'

export default function AdminProductNewPage() {
  const navigate = useNavigate()
  const { token } = useAuth()

  const [sku, setSku] = useState('')
  const [name, setName] = useState('')
  const [price, setPrice] = useState('0')
  const [category, setCategory] = useState<ProductCategory | ''>('')
  const [description, setDescription] = useState('')
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (!token) {
      setError('로그인이 필요합니다.')
      return
    }
    if (!sku.trim()) {
      setError('SKU를 입력해 주세요.')
      return
    }
    if (!name.trim()) {
      setError('상품명을 입력해 주세요.')
      return
    }
    const parsedPrice = Number(price)
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError('판매가격은 0 이상의 숫자여야 합니다.')
      return
    }
    if (!category) {
      setError('카테고리를 선택해 주세요.')
      return
    }
    if (!imageUrl) {
      setError('메인 이미지를 업로드해 주세요.')
      return
    }

    setSubmitting(true)
    try {
      const result = await createProduct(token, {
        sku: sku.trim(),
        name: name.trim(),
        price: parsedPrice,
        category,
        image: imageUrl,
        description: description.trim() || undefined,
      })

      if (!result.ok) {
        setError(result.error)
        return
      }

      navigate('/admin/products', { replace: true })
    } catch {
      setError('상품 등록 중 오류가 발생했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="admin-products-panel">
      <div className="admin-products-panel-head">
        <h2>새 상품 등록</h2>
        <Link to="/admin" className="admin-products-back">
          관리자 대시보드
        </Link>
      </div>

      <form className="admin-product-form" onSubmit={handleSubmit} noValidate>
        <div className="admin-product-form-grid">
          <div className="admin-product-form-col">
            <label className="admin-product-field">
              <span>SKU</span>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="예: TOP-001"
                autoComplete="off"
              />
            </label>

            <label className="admin-product-field">
              <span>상품명</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="상품명을 입력하세요"
              />
            </label>

            <label className="admin-product-field">
              <span>판매가격</span>
              <input
                type="number"
                min={0}
                step={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </label>

            <label className="admin-product-field">
              <span>카테고리</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory | '')}
              >
                <option value="">카테고리 선택</option>
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="admin-product-form-col">
            <label className="admin-product-field admin-product-field--textarea">
              <span>상품 설명</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="상품에 대한 자세한 설명을 입력하세요"
                rows={8}
              />
            </label>

            <div className="admin-product-field">
              <span>메인 이미지</span>
              <CloudinaryImageUpload
                imageUrl={imageUrl}
                onImageChange={setImageUrl}
                disabled={submitting}
              />
            </div>
          </div>
        </div>

        {error ? (
          <p className="admin-product-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="admin-product-form-actions">
          <Link to="/admin/products" className="admin-product-btn admin-product-btn--ghost">
            취소
          </Link>
          <button
            type="submit"
            className="admin-product-btn admin-product-btn--primary"
            disabled={submitting}
          >
            {submitting ? '등록 중…' : '상품 등록'}
          </button>
        </div>
      </form>
    </section>
  )
}
