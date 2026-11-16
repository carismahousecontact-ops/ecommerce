import { useState } from 'react'
import './App.css'

const products = [
  { id: '1', nameAr: 'الساعة الكلاسيكية', price: 899, description: 'تصميم خالد', image: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=400' },
  { id: '2', nameAr: 'الحزام الجلدي', price: 249, description: 'جلد طبيعي فاخر', image: 'https://images.unsplash.com/photo-1624222247344-550fb605bf28?w=400' },
  { id: '3', nameAr: 'المحفظة اليومية', price: 199, description: 'رفيعة وعملية', image: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=400' },
]

export default function App() {
  const [cart, setCart] = useState<{id: string, nameAr: string, price: number, qty: number}[]>([])
  const [showCheckout, setShowCheckout] = useState(false)
  const [done, setDone] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', address: '' })

  const add = (p: typeof products[0]) => {
    setCart(prev => {
      const ex = prev.find(i => i.id === p.id)
      if (ex) return prev.map(i => i.id === p.id ? {...i, qty: i.qty + 1} : i)
      return [...prev, { id: p.id, nameAr: p.nameAr, price: p.price, qty: 1 }]
    })
  }
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0)

  if (done) return (
    <div className="app">
      <header className="header"><div className="brand">CARISMA <span>HOUSE</span></div></header>
      <main className="success">
        <h1>تم استلام طلبك بنجاح</h1>
        <p>الدفع عند الاستلام. سيتم التواصل معك قريباً.</p>
        <button onClick={() => setDone(false)}>العودة للمتجر</button>
      </main>
    </div>
  )

  return (
    <div className="app">
      <header className="header">
        <div className="brand">CARISMA <span>HOUSE</span></div>
        <p className="tagline">أناقة تُعرَف بتفاصيلها</p>
        <button className="cart-btn" onClick={() => setShowCheckout(true)}>السلة ({cart.reduce((s,i)=>s+i.qty,0)}) — {total} ر.س</button>
      </header>
      <main>
        <section className="hero">
          <h1>حضورك يبدأ من <em>تفاصيلك</em></h1>
          <p>ساعات، أحزمة، محافظ وإكسسوارات رجالية فاخرة</p>
        </section>
        <section className="products">
          <h2>المجموعة</h2>
          <div className="grid">
            {products.map(p => (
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
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>إتمام الطلب — الدفع عند الاستلام</h2>
            {cart.length === 0 ? <p>السلة فارغة</p> : (
              <>
                <ul className="cart-list">{cart.map(i => <li key={i.id}>{i.nameAr} × {i.qty} — {i.price * i.qty} ر.س</li>)}</ul>
                <p className="total">الإجمالي: {total} ر.س</p>
                <form onSubmit={e => { e.preventDefault(); console.log({form, cart, total}); setDone(true); setShowCheckout(false); setCart([]) }}>
                  <input required placeholder="الاسم الكامل" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
                  <input required type="tel" placeholder="رقم الجوال" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
                  <textarea required placeholder="عنوان التوصيل" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
                  <p className="cod-note">الدفع نقداً عند الاستلام (COD)</p>
                  <button type="submit">تأكيد الطلب</button>
                </form>
              </>
            )}
            <button className="close" onClick={() => setShowCheckout(false)}>إغلاق</button>
          </div>
        </div>
      )}
      <footer><p>© 2026 CARISMA HOUSE</p></footer>
    </div>
  )
}
