import { useEffect } from 'react';
import { Link, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { useData } from './api.ts';
import { useCart } from './cart.ts';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { Home } from './pages/Home.tsx';
import { Store } from './pages/Store.tsx';
import { Contact } from './pages/Contact.tsx';
import { ProductPage } from './pages/Product.tsx';
import { CartPage } from './pages/Cart.tsx';
import { Track } from './pages/Track.tsx';
import { Staff } from './pages/Staff.tsx';
import type { Product } from '../../shared/constants.ts';

export interface Info {
  whatsapp: string; bankName: string; bankBranch: string; accountName: string; accountNumber: string;
  deliveryFee: number; contactPhone: string; shopEmail: string; demo: boolean;
}

export interface User { username: string; mustChange: boolean }

export function App() {
  const { pathname, hash, key } = useLocation();
  const how = useNavigationType();
  const { data: info, reload: reloadInfo } = useData<Info>('/shop/info');
  const { data: user, reload: reloadUser } = useData<User | null>('/auth/me');
  const office = pathname.startsWith('/staff');
  const { data: products = [], error: productsError, reload: reloadProducts } = useData<Product[]>('/shop/products');
  const count = Object.values(useCart()).reduce((a, b) => a + b, 0);
  useEffect(() => {
    if (hash) setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 150);
    // Filter changes replace the address and must not move the page.
    else if (how !== 'REPLACE') window.scrollTo(0, 0);
  }, [pathname, hash, key, how]);

  // Settings changed in the dashboard must show as soon as the store is opened again.
  useEffect(() => { if (!office) { reloadInfo(); reloadProducts(); } }, [office, reloadInfo, reloadProducts]);
  useEffect(() => {
    window.addEventListener('signed-out', reloadUser);
    return () => window.removeEventListener('signed-out', reloadUser);
  }, [reloadUser]);

  if (office) return <Staff user={user} reload={reloadUser} />;
  return (
    <>
      {info?.demo && <p className="demo">Demonstration store. No real orders are fulfilled, so please do not send money.</p>}
      <Header products={products} staff={!!user} count={count} />
      <Routes>
        <Route path="/" element={<Home info={info} products={products} error={productsError} />} />
        <Route path="/store" element={<Store />} />
        <Route path="/contact" element={<Contact info={info} />} />
        <Route path="/product/:id" element={<ProductPage />} />
        <Route path="/cart" element={<CartPage info={info} />} />
        <Route path="/track" element={<Track info={info} />} />
        <Route path="*" element={<main className="page"><h1>Page not found</h1><Link to="/">Back to the store</Link></main>} />
      </Routes>
      <Footer info={info} />
    </>
  );
}
