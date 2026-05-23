import type { Order } from '@/api/orders'
import type { PatchOrderPayload } from '@/api/orders'

export type OrderDisplayStatus =
  | 'all'
  | 'confirmed'
  | 'preparing'
  | 'shipping_start'
  | 'shipped'
  | 'delivered'
  | 'cancelled'

export const ORDER_STATUS_TABS: Array<{ id: OrderDisplayStatus; label: string }> = [
  { id: 'all', label: '전체' },
  { id: 'confirmed', label: '주문확인' },
  { id: 'preparing', label: '상품준비중' },
  { id: 'shipping_start', label: '배송시작' },
  { id: 'shipped', label: '배송중' },
  { id: 'delivered', label: '배송완료' },
  { id: 'cancelled', label: '주문취소' },
]

export const ORDER_STATUS_LABEL: Record<OrderDisplayStatus, string> = {
  all: '전체',
  confirmed: '주문확인',
  preparing: '상품준비중',
  shipping_start: '배송시작',
  shipped: '배송중',
  delivered: '배송완료',
  cancelled: '주문취소',
}

/** 드롭다운에서 선택 가능한 상태 (전체 제외) */
export const ORDER_STATUS_SELECT_OPTIONS = ORDER_STATUS_TABS.filter((t) => t.id !== 'all')

export function getOrderDisplayStatus(order: Order): OrderDisplayStatus {
  if (order.paymentStatus === 'failed' || order.paymentStatus === 'refunded') {
    return 'cancelled'
  }
  if (order.status === 'delivered') return 'delivered'
  if (order.status === 'shipped') {
    return order.trackingNumber?.trim() ? 'shipped' : 'shipping_start'
  }
  if (order.status === 'preparing') return 'preparing'
  if (order.status === 'paid' || order.paymentStatus === 'paid') return 'confirmed'
  return 'confirmed'
}

export function matchesOrderStatusFilter(order: Order, filter: OrderDisplayStatus): boolean {
  if (filter === 'all') return true
  return getOrderDisplayStatus(order) === filter
}

export function generateTrackingNumber(orderNumber: string) {
  const suffix = orderNumber.replace(/\D/g, '').slice(-8).padStart(8, '0')
  return `1Z999AA${suffix}`
}

export function buildPatchForDisplayStatus(
  status: OrderDisplayStatus,
  order: Order,
): PatchOrderPayload | null {
  switch (status) {
    case 'confirmed':
      return { status: 'paid', paymentStatus: 'paid' }
    case 'preparing':
      return { status: 'preparing', paymentStatus: 'paid' }
    case 'shipping_start':
      return {
        status: 'shipped',
        paymentStatus: 'paid',
        trackingNumber: order.trackingNumber?.trim() || generateTrackingNumber(order.orderNumber),
      }
    case 'shipped':
      return {
        status: 'shipped',
        paymentStatus: 'paid',
        trackingNumber: order.trackingNumber?.trim() || generateTrackingNumber(order.orderNumber),
      }
    case 'delivered':
      return { status: 'delivered', paymentStatus: 'paid' }
    case 'cancelled':
      return { paymentStatus: 'failed' }
    default:
      return null
  }
}
