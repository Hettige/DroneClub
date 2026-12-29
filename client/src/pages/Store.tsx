import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../api.ts';
import { Card } from '../components/Card.tsx';
import { money, SERIES } from '../../../shared/constants.ts';
import type { Product } from '../../../shared/constants.ts';

const STEP = 20;

export function Store() {
  const { data: all, error } = useData<Product[]>('/shop/products');
  // The filters live in the address, so menu links work and Back restores them.
  const [query, setQuery] = useSearchParams();
  const kind = query.get('kind') ?? '', series = query.get('series') ?? '', search = query.get('q') ?? '', sort = query.get('sort') ?? 'featured';
  const [limit, setLimit] = useState<number>();
  const [panel, setPanel] = useState(false);
  // How many are on screen is in the address too, so Back returns to the same list.
  const visible = Math.max(STEP, Number(query.get('show')) || STEP);
  const set = (name: string, value: string) => setQuery((old) => {
    if (value) old.set(name, value); else old.delete(name);
    // A changed filter or order starts again from the first twenty.
    if (name !== 'show') old.delete('show');
    return old;
  }, { replace: true });

  const list = all ?? [];
  const top = Math.max(0, ...list.map((p) => p.price));
  const max = limit ?? top;
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = list.filter((p) => p.price <= max && words.every((w) => `${p.name} ${p.series} ${p.code}`.toLowerCase().includes(w)));
  const shown = matches.filter((p) => (!kind || p.kind === kind) && (!series || p.series === series))
    .sort((a, b) => (sort === 'low' ? a.price - b.price : sort === 'high' ? b.price - a.price : 0));
  const count = (k: string, s: string) => matches.filter((p) => (!k || p.kind === k) && (!s || p.series === s)).length;
  const filtered = kind || series || search || limit !== undefined;
  const option = (name: string, value: string, current: string, label: string, n: number) => (
    <button key={value} className={current === value ? 'on' : ''} aria-pressed={current === value} onClick={() => set(name, value)}>{label}<span>{n}</span></button>
  );

  return (
    <main>
      <section className="banner">
        <h1>{series || (kind === 'drone' ? 'Drones' : kind === 'accessory' ? 'Accessories and spare parts' : 'Store')}</h1>
        <p>Prices in rupees. Delivery to your door.</p>
      </section>
      <div className="page store">
        <aside className={panel ? 'open' : ''}>
          <h4>Category</h4>
          <div className="options">
            {option('kind', '', kind, 'Everything', count('', series))}
            {option('kind', 'drone', kind, 'Drones', count('drone', series))}
            {option('kind', 'accessory', kind, 'Spare parts', count('accessory', series))}
          </div>
          <h4>Series</h4>
          <div className="options">
            {option('series', '', series, 'Every series', count(kind, ''))}
            {SERIES.filter((s) => list.some((p) => p.series === s)).map((s) => option('series', s, series, s, count(kind, s)))}
          </div>
          <h4>Price</h4>
          <label className="range">Up to <b>{money(max)}</b>
            <input type="range" min={0} max={top} step={1000} value={max} onChange={(e) => { setLimit(Number(e.target.value)); set('show', ''); }} />
          </label>
        </aside>
        <div>
          <div className="filters">
            <input type="search" placeholder="Search drones and parts" value={search} onChange={(e) => set('q', e.target.value)} aria-label="Search" />
            <select value={sort} onChange={(e) => set('sort', e.target.value === 'featured' ? '' : e.target.value)} aria-label="Sort">
              <option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option>
            </select>
            <button className="filterbtn" aria-expanded={panel} onClick={() => setPanel(!panel)}>{panel ? 'Hide filters' : 'Filters'}</button>
          </div>
          <p className="muted">
            {all ? `${shown.length} of ${list.length} products match` : 'Loading…'}
            {filtered && <button className="clear" onClick={() => { setLimit(undefined); setQuery({}, { replace: true }); }}>Clear filters</button>}
          </p>
          {error && <p className="error">{error}</p>}
          {all && !shown.length && <p className="empty">Nothing matches. Try a different search or clear the filters.</p>}
          <div className="grid">{shown.slice(0, visible).map((p) => <Card key={p.id} p={p} />)}</div>
          {!!shown.length && (
            <div className="more">
              <p>Showing {Math.min(visible, shown.length)} of {shown.length}</p>
              <progress max={shown.length} value={Math.min(visible, shown.length)} aria-hidden="true" />
              {visible < shown.length && <button className="btn" onClick={() => set('show', String(visible + STEP))}>Load {Math.min(STEP, shown.length - visible)} more</button>}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
