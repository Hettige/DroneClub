import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { photo } from '../api.ts';
import { LEVELS } from '../levels.ts';
import { Icon } from './Icon.tsx';
import { money, SERIES } from '../../../shared/constants.ts';
import type { Product } from '../../../shared/constants.ts';

export const storeLink = (kind: string, series = '') => `/store?kind=${kind}${series ? `&series=${encodeURIComponent(series)}` : ''}`;

export function Header({ products, staff, count }: { products: Product[]; staff: boolean; count: number }) {
  const [mega, setMega] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [tab, setTab] = useState<'drone' | 'accessory'>('drone');
  const { key, pathname } = useLocation();

  // Any navigation closes both menus.
  useEffect(() => { setMega(false); setDrawer(false); }, [key]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMega(false); setDrawer(false); } };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);
  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [drawer]);

  const drones = products.filter((p) => p.kind === 'drone');
  const partSeries = SERIES.filter((s) => products.some((p) => p.kind === 'accessory' && p.series === s));
  const featured = drones.find((p) => p.series === 'Mavic Pro') ?? drones[0];
  const cart = (
    <NavLink to="/cart" className="cartlink">Cart<span key={count} className={count ? 'badge bump' : 'badge'}>{count}</span></NavLink>
  );

  return (
    <header className="site" onMouseLeave={() => setMega(false)}>
      <div className="bar">
        <Link to="/" className="brand"><img src="/icon.svg" alt="" />Drone<b>Club</b></Link>
        <nav className="main" aria-label="Main">
          <NavLink to="/" end onMouseEnter={() => setMega(false)}>Home</NavLink>
          <span className="storenav" onMouseEnter={() => setMega(true)}>
            <Link to="/store" className={pathname === '/store' ? 'active' : ''} aria-current={pathname === '/store' ? 'page' : undefined}>Store</Link>
            <button aria-label="Show the store menu" aria-expanded={mega} aria-controls="mega" onClick={() => setMega(!mega)}>▾</button>
          </span>
          <Link to="/#about" onMouseEnter={() => setMega(false)}>About</Link>
          <NavLink to="/contact" onMouseEnter={() => setMega(false)}>Contact</NavLink>
          <NavLink to="/track" onMouseEnter={() => setMega(false)}>Track order</NavLink>
        </nav>
        <div className="side">
          <Link to="/staff" className="staffbtn">{staff ? 'Dashboard' : 'Staff sign-in'}</Link>
          {cart}
          <button className="burger" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)}><span /></button>
        </div>
      </div>

      {mega && (
        <div id="mega" className="mega">
          <div className="mega-in">
            <div className="rail">
              {([['drone', 'box', 'Drones', `${drones.length} models`], ['accessory', 'tool', 'Spare parts', `${products.length - drones.length} items`]] as const).map(([k, icon, label, note]) => (
                <button key={k} className={tab === k ? 'on' : ''} aria-pressed={tab === k} onMouseEnter={() => setTab(k)} onClick={() => setTab(k)}>
                  <Icon name={icon} /><span><b>{label}</b><small>{note}</small></span>
                </button>
              ))}
              <Link to="/store" className="all">Open the full store →</Link>
            </div>

            {tab === 'drone' ? (
              <div className="pane levels3">
                {LEVELS.map((level) => (
                  <div key={level.title}>
                    <h4>{level.title}</h4>
                    {drones.filter((p) => level.series.includes(p.series)).sort((a, b) => a.price - b.price).map((p) => (
                      <Link key={p.id} to={`/product/${p.id}`} className="item"><img src={photo(p.photos[0])} alt="" /><span>{p.name}<small>{money(p.price)}</small></span></Link>
                    ))}
                  </div>
                ))}
              </div>
            ) : (
              <div className="pane parts">
                <h4>Choose your drone</h4>
                <div>
                  {partSeries.map((s) => {
                    const own = products.filter((p) => p.kind === 'accessory' && p.series === s);
                    const drone = drones.find((p) => p.series === s);
                    return <Link key={s} to={storeLink('accessory', s)} className="item"><img src={photo(drone?.photos[0])} alt="" /><span>{s}<small>{own.length} parts from {money(Math.min(...own.map((p) => p.price)))}</small></span></Link>;
                  })}
                </div>
              </div>
            )}

            {featured && (
              <Link to={`/product/${featured.id}`} className="promo">
                <span className="eyebrow">Featured</span>
                <img src={photo(featured.photos[0])} alt="" />
                <b>{featured.name}</b>
                <small>{featured.summary}</small>
                <span className="promo-price">{money(featured.price)}<i>View →</i></span>
              </Link>
            )}
          </div>
          <div className="mega-foot">
            <span><Icon name="truck" />Delivered to your door</span>
            <Link to="/track"><Icon name="box" />Track an order</Link>
            <Link to="/contact"><Icon name="chat" />Ask which part fits</Link>
          </div>
        </div>
      )}
      {mega && <div className="veil" onMouseEnter={() => setMega(false)} onClick={() => setMega(false)} />}

      {drawer && <button className="shade" aria-label="Close menu" onClick={() => setDrawer(false)} />}
      <nav className={drawer ? 'drawer open' : 'drawer'} aria-label="Mobile" inert={!drawer}>
        <div className="head"><span className="brand">Drone<b>Club</b></span><button aria-label="Close menu" onClick={() => setDrawer(false)}>×</button></div>
        <NavLink to="/" end>Home</NavLink>
        <details>
          <summary>Drones</summary>
          {drones.map((p) => <Link key={p.id} to={`/product/${p.id}`}>{p.name}</Link>)}
          <Link to={storeLink('drone')}>All drones →</Link>
        </details>
        <details>
          <summary>Spare parts</summary>
          {partSeries.map((s) => <Link key={s} to={storeLink('accessory', s)}>{s}</Link>)}
          <Link to={storeLink('accessory')}>All spare parts →</Link>
        </details>
        <NavLink to="/store">Store</NavLink>
        <Link to="/#about">About us</Link>
        <NavLink to="/contact">Contact us</NavLink>
        <NavLink to="/track">Track order</NavLink>
        <Link to="/staff">{staff ? 'Dashboard' : 'Staff sign-in'}</Link>
      </nav>
    </header>
  );
}
