import { apiBase } from '@/config/env'

export const PRODUCT_CATEGORIES = ['상의', '하의', '악세사리'] as const
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number]

export const PRODUCTS_PER_PAGE = 4

export type Product = {
  _id: string
  sku: string
  name: string
  price: number
  category: ProductCategory
  image: string
  description?: string
  createdAt?: string
  updatedAt?: string
}

export type ProductsListResult = {
  items: Product[]
  page: number
  limit: number
  total: number
  totalPages: number
}

export type CreateProductPayload = {
  sku: string
  name: string
  price: number
  category: ProductCategory
  image: string
  description?: string
}

export type CreateProductResult =
  | { ok: true; status: number; product: Product }
  | { ok: false; status: number; error: string }

type ListProductsParams = {
  category?: string
  page?: number
  limit?: number
}

const emptyList: ProductsListResult = {
  items: [],
  page: 1,
  limit: PRODUCTS_PER_PAGE,
  total: 0,
  totalPages: 0,
}

export async function listProducts(
  params: ListProductsParams = {},
): Promise<ProductsListResult> {
  const search = new URLSearchParams()
  search.set('page', String(params.page ?? 1))
  search.set('limit', String(params.limit ?? PRODUCTS_PER_PAGE))
  if (params.category) {
    search.set('category', params.category)
  }

  const res = await fetch(`${apiBase}/products?${search.toString()}`)
  if (!res.ok) return emptyList

  const data = (await res.json()) as ProductsListResult
  return {
    items: Array.isArray(data.items) ? data.items : [],
    page: data.page ?? 1,
    limit: data.limit ?? PRODUCTS_PER_PAGE,
    total: data.total ?? 0,
    totalPages: data.totalPages ?? 0,
  }
}

/** 관리자 대시보드 통계용 — 전체 상품 조회 */
export async function listAllProducts(): Promise<Product[]> {
  const res = await fetch(`${apiBase}/products?page=1&limit=${100}`)
  if (!res.ok) return []
  const data = (await res.json()) as ProductsListResult
  return Array.isArray(data.items) ? data.items : []
}

export async function getProduct(id: string): Promise<Product | null> {
  const res = await fetch(`${apiBase}/products/${encodeURIComponent(id)}`)
  if (!res.ok) return null
  return (await res.json()) as Product
}

export async function createProduct(
  token: string,
  payload: CreateProductPayload,
): Promise<CreateProductResult> {
  const res = await fetch(`${apiBase}/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  })

  const data = (await res.json().catch(() => ({}))) as Product & { error?: string }

  if (!res.ok) {
    const fromBody =
      typeof data.error === 'string' && data.error.trim() !== '' ? data.error : null
    let error = fromBody ?? `요청 실패 (${res.status})`
    if (res.status === 502 || res.status === 503 || res.status === 504) {
      error =
        '백엔드에 연결되지 않았습니다. 서버(포트 5000)와 MongoDB가 실행 중인지 확인해 주세요.'
    }
    return { ok: false, status: res.status, error }
  }

  return { ok: true, status: res.status, product: data as Product }
}
