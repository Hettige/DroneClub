import { Link } from 'react-router-dom';
import { photo } from '../api.ts';
import { setQty, useCart } from '../cart.ts';
import { money } from '../../../shared/constants.ts';
import type { Product } from '../../../shared/constants.ts';

export function Card({ p }: { p: Product }) {
  const inCart = useCart()[p.id] ?? 0;
  return (
    <article className="card">
      <Link to={`/product/${p.id}`} className="shot">
        <img src={photo(p.photos[0])} alt={p.name} loading="lazy" />
        {p.photos[1] && <img src={photo(p.photos[1])} alt="" loading="lazy" className="alt" />}
      </Link>
      <span className="tag">{p.series}</span>
      <h3><Link to={`/product/${p.id}`}>{p.name}</Link></h3>
      <div className="buy">
        <strong>{money(p.price)}</strong>
        <button disabled={!p.stock || inCart >= Math.min(10, p.stock)} onClick={() => setQty(p.id, inCart + 1)}>
          {!p.stock ? 'Sold out' : inCart ? `In cart (${inCart})` : 'Add'}
        </button>
      </div>
    </article>
  );
}
