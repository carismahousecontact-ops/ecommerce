export type DeliveryMode = 'HOME_DELIVERY' | 'STOP_DESK'

export type OrderStatus =
  | 'PENDING_CONFIRMATION'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED_PAID'
  | 'CANCELLED'
  | 'RETURNED'

export interface OrderItem {
  productId: string
  variantId?: string
  nameAr: string
  nameFr?: string
  qty: number
  unitPriceDzd: number
  lineTotalDzd: number
}

export interface CreateOrderInput {
  customerName: string
  phone: string
  address: string
  wilayaCode: string
  dairaName?: string
  communeName?: string
  deliveryMode: DeliveryMode
  items: Array<{
    productId: string
    variantId?: string
    qty: number
  }>
  notes?: string
}

export interface Order {
  id: string
  customerName: string
  phone: string
  address: string
  wilayaCode: string
  dairaName?: string
  communeName?: string
  items: OrderItem[]
  subtotalDzd: number
  deliveryFeeDzd: number
  totalAmountDzd: number
  deliveryMode: DeliveryMode
  paymentMethod: 'COD'
  status: OrderStatus
  createdAt: import("firebase/firestore").Timestamp | Date
  updatedAt?: import("firebase/firestore").Timestamp | Date
  notes?: string
}

export const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_CONFIRMATION: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED_PAID', 'RETURNED'],
  DELIVERED_PAID: [],
  CANCELLED: [],
  RETURNED: [],
}
