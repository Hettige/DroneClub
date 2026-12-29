import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { photo, useData } from '../api.ts';
import { setQty, useCart } from '../cart.ts';
import { Card } from '../components/Card.tsx';
import { money } from '../../../shared/constants.ts';
import type { Product } from '../../../shared/constants.ts';

export function ProductPage() {
  const { id } = useParams();
  const { data: all } = useData<Product[]>('/shop/products');
  const cart = useCart();
  const go = useNavigate();
  const [shot, setShot] = useState(0);
  const [qty, choose] = useState(1);
  useEffect(() => { setShot(0); choose(1); }, [id]);

  if (!all) return <main className="page">Loading…</main>;
  const p = all.find((x) => x.id === Number(id));
  if (!p) return <main className="page"><h1>This item is no longer sold</h1><Link to="/">Back to the store</Link></main>;

  const room = Math.max(0, Math.min(10, p.stock) - (cart[p.id] ?? 0));
  const add = () => setQty(p.id, (cart[p.id] ?? 0) + Math.min(qty, room));
  const related = all.filter((x) => x.id !== p.id && x.series === p.series);

  return (
    <main className="page">
      <Link to="/store" className="back">← All products</Link>
      <div className="product">
        <div>
          <div className="stage"><img key={shot} src={photo(p.photos[shot])} alt={p.name} /></div>
          <div className="thumbs">{p.photos.map((f, i) =>
            <button key={f.id} className={i === shot ? 'on' : ''} onClick={() => setShot(i)} aria-label={`Photo ${i + 1}`}><img src={photo(f)} alt="" /></button>)}</div>
        </div>
        <div>
          <span className="tag">{p.series} · {p.code}</span>
          <h1>{p.name}</h1>
          <p className="price">{money(p.price)}</p>
          <p>{p.summary}</p>
          <ul className="specs">{p.specs.map((s) => <li key={s}>{s}</li>)}</ul>
          <p className={p.stock > 2 ? 'stock' : 'stock few'}>{p.stock ? `${p.stock} in stock` : 'Sold out'} · {p.warranty} month warranty · Home delivery</p>
          {room > 0 && (
            <div className="actions">
              <select value={qty} onChange={(e) => choose(Number(e.target.value))} aria-label="Quantity">
                {Array.from({ length: room }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
              </select>
              <button className="btn" onClick={add}>Add to cart</button>
              <button className="btn ghost" onClick={() => { add(); go('/cart'); }}>Buy now</button>
            </div>
          )}
          {!!cart[p.id] && <p><Link to="/cart">{cart[p.id]} in your cart. Go to checkout →</Link></p>}
        </div>
      </div>
      {!!related.length && <><h2>More for {p.series}</h2><div className="grid">{related.map((r) => <Card key={r.id} p={r} />)}</div></>}
    </main>
  );
}
