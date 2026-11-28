import { useEffect, useState } from 'react'
import {
  fetchUserOrders,
  getFirebaseErrorMessage,
  type OrderRecord,
} from '../services/firebaseService'

interface OrdersModalProps {
  uid: string
  onClose: () => void
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'قيد المراجعة',
  confirmed: 'تم التأكيد',
  shipped: 'تم الشحن',
  delivered: 'تم التوصيل',
  cancelled: 'ملغي',
}

export function OrdersModal({ uid, onClose }: OrdersModalProps) {
  const [orders, setOrders] = useState<OrderRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchUserOrders(uid)
      .then((data) => {
        if (!cancelled) setOrders(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getFirebaseErrorMessage(err, 'تعذر تحميل الطلبات.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [uid])

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>طلباتي</h2>
        {loading && <p className="muted-note">جاري تحميل طلباتك...</p>}
        {error && <p className="error-msg">{error}</p>}
        {!loading && !error && orders.length === 0 && (
          <p className="muted-note">لا توجد طلبات مسجلة بعد.</p>
        )}
        {!loading && orders.length > 0 && (
          <ul className="orders-list">
            {orders.map((order) => (
              <li key={order.id} className="order-card">
                <div className="order-head">
                  <span className="order-id">#{order.id.slice(0, 8)}</span>
                  <span className="order-status">
                    {STATUS_LABELS[order.status] ?? order.status}
                  </span>
                </div>
                <ul className="order-items">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      {item.nameAr} × {item.qty}
                    </li>
                  ))}
                </ul>
                <p className="order-total">الإجمالي: {order.total} ر.س</p>
              </li>
            ))}
          </ul>
        )}
        <button className="close" type="button" onClick={onClose}>
          إغلاق
        </button>
      </div>
    </div>
  )
}
