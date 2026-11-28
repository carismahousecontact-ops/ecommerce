import { useEffect, useState, type FormEvent } from 'react'
import type { User } from 'firebase/auth'
import './App.css'
import { AuthModal } from './components/AuthModal'
import { OrdersModal } from './components/OrdersModal'
import {
  DEFAULT_PRODUCTS,
  fetchProductsFromFirestore,
  fetchUserProfile,
  getFirebaseErrorMessage,
  logoutUser,
  submitOrder,
  subscribeToAuth,
  type CartItem,
  type CheckoutForm,
  type Product,
} from './services/firebaseService'

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS)
  const [cart, setCart] = useState<CartItem[]>([])
  const [showCheckout, setShowCheckout] = useState(false)
  const [showAuth, setShowAuth] = useState(false)
  const [showOrders, setShowOrders] = useState(false)
  const [lastOrderId, setLastOrderId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const [form, setForm] = useState<CheckoutForm>({ name: '', phone: '', address: '' })

  useEffect(() => {
    return subscribeToAuth((currentUser) => {
      setUser(currentUser)
      if (!currentUser) {
        setProducts(DEFAULT_PRODUCTS)
      }
      setAuthReady(true)
    })
  }, [])

  useEffect(() => {
    if (!user) return

    let cancelled = false
    fetchProductsFromFirestore()
      .then((items) => {
        if (!cancelled) setProducts(items)
      })
      .catch(() => {
        if (!cancelled) setProducts(DEFAULT_PRODUCTS)
      })

    fetchUserProfile(user.uid)
      .then((profile) => {
        if (cancelled) return
        setForm((prev) => ({
          name: prev.name || profile?.displayName || user.displayName || '',
          phone: prev.phone || profile?.phone || '',
          address: prev.address || profile?.address || '',
        }))
      })
      .catch(() => {
        // Ignore profile preload failures; user can fill the checkout form manually.
      })

    return () => {
      cancelled = true
    }
  }, [user])

  const add = (p: Product) => {
    setCart((prev) => {
      const ex = prev.find((i) => i.id === p.id)
      if (ex) return prev.map((i) => (i.id === p.id ? { ...i, qty: i.qty + 1 } : i))
      return [...prev, { id: p.id, nameAr: p.nameAr, price: p.price, qty: 1 }]
    })
  }

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0)

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) {
      setShowAuth(true)
      return
    }
    if (cart.length === 0) return

    setCheckoutError(null)
    setSubmitting(true)
    try {
      const orderId = await submitOrder(user.uid, form, cart, total)
      setLastOrderId(orderId)
      setShowCheckout(false)
      setCart([])
    } catch (err) {
      setCheckoutError(getFirebaseErrorMessage(err, 'تعذر حفظ الطلب، يرجى التحقق من البيانات والمحاولة مرة أخرى.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleLogout = async () => {
    await logoutUser()
    setShowOrders(false)
  }

  if (lastOrderId) {
    return (
      <div className="app">
        <header className="header">
          <div className="brand">CARISMA <span>HOUSE</span></div>
        </header>
        <main className="success">
          <h1>تم استلام طلبك بنجاح</h1>
          <p>رقم الطلب: #{lastOrderId.slice(0, 8)}</p>
          <p>الدفع عند الاستلام. سيتم التواصل معك قريباً.</p>
          <button onClick={() => setLastOrderId(null)}>العودة للمتجر</button>
        </main>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="header">
        <div className="brand">CARISMA <span>HOUSE</span></div>
        <p className="tagline">أناقة تُعرَف بتفاصيلها</p>
        <div className="header-actions">
          {authReady && (
            user ? (
              <>
                <span className="user-badge">{user.displayName || user.email}</span>
                <button className="ghost-btn" onClick={() => setShowOrders(true)}>
                  طلباتي
                </button>
                <button className="ghost-btn" onClick={handleLogout}>
                  خروج
                </button>
              </>
            ) : (
              <button className="ghost-btn" onClick={() => setShowAuth(true)}>
                تسجيل الدخول
              </button>
            )
          )}
          <button className="cart-btn" onClick={() => setShowCheckout(true)}>
            السلة ({cart.reduce((s, i) => s + i.qty, 0)}) — {total} ر.س
          </button>
        </div>
      </header>

      <main>
        <section className="hero">
          <h1>حضورك يبدأ من <em>تفاصيلك</em></h1>
          <p>ساعات، أحزمة، محافظ وإكسسوارات رجالية فاخرة</p>
        </section>

        <section className="products">
          <h2>المجموعة</h2>
          <div className="grid">
            {products.map((p) => (
              <article key={p.id} className="card">
                <img src={p.image} alt={p.nameAr} />
                <div className="info">
                  <h3>{p.nameAr}</h3>
                  <p>{p.description}</p>
                  <div className="price-row">
                    <span className="price">{p.price} ر.س</span>
                    <button onClick={() => add(p)}>أضف للسلة</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      {showCheckout && (
        <div className="modal-overlay" onClick={() => setShowCheckout(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>إتمام الطلب — الدفع عند الاستلام</h2>
            {cart.length === 0 ? (
              <p>السلة فارغة</p>
            ) : (
              <>
                <ul className="cart-list">
                  {cart.map((i) => (
                    <li key={i.id}>
                      {i.nameAr} × {i.qty} — {i.price * i.qty} ر.س
                    </li>
                  ))}
                </ul>
                <p className="total">الإجمالي: {total} ر.س</p>

                {!user ? (
                  <div className="auth-prompt">
                    <p className="muted-note">
                      يرجى تسجيل الدخول أو إنشاء حساب بالبريد الإلكتروني لإتمام طلبك وحفظه في حسابك.
                    </p>
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => setShowAuth(true)}
                    >
                      تسجيل الدخول / إنشاء حساب
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleCheckoutSubmit}>
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      placeholder="الاسم الكامل"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                    <input
                      required
                      type="tel"
                      minLength={6}
                      maxLength={25}
                      placeholder="رقم الجوال"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                    <textarea
                      required
                      minLength={5}
                      maxLength={300}
                      placeholder="عنوان التوصيل"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                    />
                    <p className="cod-note">الدفع نقداً عند الاستلام (COD)</p>
                    {checkoutError && <p className="error-msg">{checkoutError}</p>}
                    <button type="submit" disabled={submitting}>
                      {submitting ? 'جاري إرسال الطلب...' : 'تأكيد الطلب'}
                    </button>
                  </form>
                )}
              </>
            )}
            <button className="close" type="button" onClick={() => setShowCheckout(false)}>
              إغلاق
            </button>
          </div>
        </div>
      )}

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
      {showOrders && user && <OrdersModal uid={user.uid} onClose={() => setShowOrders(false)} />}

      <footer><p>© 2026 CARISMA HOUSE</p></footer>
    </div>
  )
}
