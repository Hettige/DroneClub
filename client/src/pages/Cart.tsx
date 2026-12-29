import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, photo, useData } from '../api.ts';
import { clearCart, setQty, useCart } from '../cart.ts';
import type { Info } from '../App.tsx';
import { money } from '../../../shared/constants.ts';
import type { Product } from '../../../shared/constants.ts';

/** Bank details and the WhatsApp button for sending the payment slip. */
export function Payment({ info, code, total }: { info: Info; code: string; total: number }) {
  const message = encodeURIComponent(`Hello DroneClub, here is my payment slip for order ${code} (${money(total)}).`);
  return (
    <div className="pay">
      <dl>
        <dt>Amount</dt><dd>{money(total)}</dd>
        <dt>Account name</dt><dd>{info.accountName}</dd>
        <dt>Bank</dt><dd>{info.bankName}, {info.bankBranch}</dd>
        <dt>Account number</dt><dd>{info.accountNumber}</dd>
        <dt>Reference</dt><dd>{code}</dd>
      </dl>
      {info.demo && <p className="error">These are sample details. Do not transfer money.</p>}
      <a className="btn whatsapp" href={`https://wa.me/${info.whatsapp}?text=${message}`} target="_blank" rel="noreferrer">Send slip on WhatsApp</a>
      <p className="muted">Attach a photo of the slip to the message.</p>
    </div>
  );
}

export function CartPage({ info }: { info?: Info }) {
  const cart = useCart();
  const { data: all, reload } = useData<Product[]>('/shop/products');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ code: string; total: number }>();
  const lines = (all ?? []).filter((p) => cart[p.id]).map((p) => ({ p, qty: cart[p.id] }));
  const goods = lines.reduce((sum, l) => sum + l.p.price * l.qty, 0);

  if (done && info) return (
    <main className="page narrow">
      <div className="tick">✓</div>
      <h1>Order {done.code} placed</h1>
      <p>Keep this code. Transfer the amount below, then send us the slip.</p>
      <Payment info={info} code={done.code} total={done.total} />
      <p><Link to="/track">Track your order</Link></p>
    </main>
  );

  const place = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const form = Object.fromEntries(new FormData(e.currentTarget));
      setDone(await api('/shop/orders', 'POST', { ...form, items: lines.map((l) => ({ id: l.p.id, qty: l.qty })) }));
      clearCart();
      window.scrollTo(0, 0);
    } catch (err: any) {
      setError(err.message);
      reload();
    } finally {
      setBusy(false);
    }
  };

  if (all && !lines.length) return <main className="page narrow"><h1>Your cart is empty</h1><Link to="/store" className="btn">Browse products</Link></main>;
  return (
    <main className="page checkout">
      <section>
        <h1>Your cart</h1>
        {lines.map(({ p, qty }) => (
          <div className="line" key={p.id}>
            <img src={photo(p.photos[0])} alt="" />
            <div><Link to={`/product/${p.id}`}>{p.name}</Link><small>{money(p.price)}</small></div>
            <div className="stepper">
              <button onClick={() => setQty(p.id, qty - 1)} aria-label="One less">−</button>
              <span>{qty}</span>
              <button onClick={() => setQty(p.id, qty + 1)} disabled={qty >= Math.min(10, p.stock)} aria-label="One more">+</button>
            </div>
            <strong>{money(p.price * qty)}</strong>
            <button className="remove" onClick={() => setQty(p.id, 0)} aria-label={`Remove ${p.name}`}>×</button>
          </div>
        ))}
        {info && <dl className="totals"><dt>Items</dt><dd>{money(goods)}</dd><dt>Delivery</dt><dd>{money(info.deliveryFee)}</dd><dt>Total</dt><dd>{money(goods + info.deliveryFee)}</dd></dl>}
      </section>
      <form onSubmit={place} className="panel">
        <h2>Delivery details</h2>
        <label>Full name<input name="name" required maxLength={100} autoComplete="name" /></label>
        <label>Phone number<input name="phone" type="tel" required maxLength={20} autoComplete="tel" /></label>
        <label>Email, for your confirmation and updates<input name="email" type="email" required maxLength={120} autoComplete="email" /></label>
        <label>Delivery address<textarea name="address" required maxLength={300} rows={3} autoComplete="street-address" /></label>
        <label>Note (optional)<input name="note" maxLength={500} /></label>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
        <p className="muted">No card is needed. You pay by bank transfer after ordering.</p>
      </form>
    </main>
  );
}
