import { apiBase } from '@/config/env'

export type CreateOrderPayload = {
  items: Array<{
    productId: string
    quantity: number
  }>
  shippingAddress: {
    receiverName: string
    phone: string
    postalCode?: string
    address1: string
    address2?: string
  }
  paymentMethod?: string
  memo?: string
}

export type OrderItem = {
  name: string
  quantity: number
  lineTotal: number
  image: string
  category?: string
  sku?: string
  price?: number
}

export type OrderUser = {
  _id?: string
  name: string
  email: string
  phone?: string
}

export type OrderShippingAddress = {
  receiverName: string
  phone: string
  postalCode?: string
  address1: string
  address2?: string
}

export type Order = {
  _id: string
  orderNumber: string
  totalAmount: number
  subtotal: number
  shippingFee: number
  discountAmount: number
  status: string
  paymentStatus: string
  items?: OrderItem[]
  shippingAddress?: OrderShippingAddress
  user?: OrderUser | string
  trackingNumber?: string
  memo?: string
  createdAt?: string
}

export type PatchOrderPayload = {
  status?: string
  paymentStatus?: string
  trackingNumber?: string
  memo?: string
}

export type OrderListResult =
  | { ok: true; items: Order[]; total: number }
  | { ok: false; error: string }

export type CreateOrderResult =
  | { ok: true; status: number; order: Order }
  | { ok: false; status: number; error: string }

export async function createOrder(
  token: string,
  payload: CreateOrderPayload,
): Promise<CreateOrderResult> {
  const res = await fetch(`${apiBase}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  })

  const data = (await res.json().catch(() => ({}))) as Partial<Order> & { error?: string }

  if (!res.ok) {
    const error =
      typeof data.error === 'string' && data.error.trim() !== ''
        ? data.error
        : `요청 실패 (${res.status})`
    return { ok: false, status: res.status, error }
  }

  return { ok: true, status: res.status, order: data as Order }
}

export async function fetchMyOrders(token: string): Promise<OrderListResult> {
  const res = await fetch(`${apiBase}/orders?limit=50`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  const data = (await res.json().catch(() => ({}))) as {
    items?: Order[]
    total?: number
    error?: string
  }

  if (!res.ok) {
    const error =
      typeof data.error === 'string' && data.error.trim() !== ''
        ? data.error
        : `요청 실패 (${res.status})`
    return { ok: false, error }
  }

  return {
    ok: true,
    items: Array.isArray(data.items) ? data.items : [],
    total: typeof data.total === 'number' ? data.total : 0,
  }
}

export type FetchOrderResult =
  | { ok: true; order: Order }
  | { ok: false; error: string }

export async function fetchOrderById(token: string, id: string): Promise<FetchOrderResult> {
  const res = await fetch(`${apiBase}/orders/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  const data = (await res.json().catch(() => ({}))) as Partial<Order> & { error?: string }

  if (!res.ok) {
    const error =
      typeof data.error === 'string' && data.error.trim() !== ''
        ? data.error
        : `요청 실패 (${res.status})`
    return { ok: false, error }
  }

  return { ok: true, order: data as Order }
}

export async function fetchAdminOrders(
  token: string,
  params?: { status?: string; limit?: number },
): Promise<OrderListResult> {
  const search = new URLSearchParams()
  search.set('limit', String(params?.limit ?? 100))
  if (params?.status) search.set('status', params.status)

  const res = await fetch(`${apiBase}/orders?${search}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  const data = (await res.json().catch(() => ({}))) as {
    items?: Order[]
    total?: number
    error?: string
  }

  if (!res.ok) {
    const error =
      typeof data.error === 'string' && data.error.trim() !== ''
        ? data.error
        : `요청 실패 (${res.status})`
    return { ok: false, error }
  }

  return {
    ok: true,
    items: Array.isArray(data.items) ? data.items : [],
    total: typeof data.total === 'number' ? data.total : 0,
  }
}

export type PatchOrderResult =
  | { ok: true; order: Order }
  | { ok: false; error: string }

export async function patchOrder(
  token: string,
  id: string,
  payload: PatchOrderPayload,
): Promise<PatchOrderResult> {
  const res = await fetch(`${apiBase}/orders/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  })

  const data = (await res.json().catch(() => ({}))) as Partial<Order> & { error?: string }

  if (!res.ok) {
    const error =
      typeof data.error === 'string' && data.error.trim() !== ''
        ? data.error
        : `요청 실패 (${res.status})`
    return { ok: false, error }
  }

  return { ok: true, order: data as Order }
}

export async function deleteOrder(
  token: string,
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await fetch(`${apiBase}/orders/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })

  const data = (await res.json().catch(() => ({}))) as { error?: string }

  if (!res.ok) {
    const error =
      typeof data.error === 'string' && data.error.trim() !== ''
        ? data.error
        : `요청 실패 (${res.status})`
    return { ok: false, error }
  }

  return { ok: true }
}
