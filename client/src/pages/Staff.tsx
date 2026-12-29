import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import type { User } from '../App.tsx';
import { api, photo, useData } from '../api.ts';
import { KINDS, NEXT, SERIES, STATUSES, money } from '../../../shared/constants.ts';
import type { Product, Status } from '../../../shared/constants.ts';

const form = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };

/** Runs a change and reports the outcome. */
function useAction() {
  const [message, setMessage] = useState<{ text: string; bad?: boolean }>();
  const run = async (work: () => Promise<unknown>, done = 'Saved.') => {
    try { await work(); setMessage({ text: done }); } catch (e: any) { setMessage({ text: e.message, bad: true }); }
  };
  return { run, note: message && <p className={message.bad ? 'error' : 'ok'} role="status">{message.text}</p> };
}

function Login({ done }: { done: () => void }) {
  const { run, note } = useAction();
  const signedOut = !!useLocation().state?.signedOut;
  return (
    <div className="login">
      <header className="top"><Link to="/" className="brand"><img src="/icon.svg" alt="" />Drone<b>Club</b></Link><nav><Link to="/">← Back to the store</Link></nav></header>
      <main>
        <form className="panel" onSubmit={(e) => { const body = form(e); run(async () => { await api('/auth/login', 'POST', body); done(); }, ''); }}>
          {signedOut && <p className="ok" role="status">You have signed out.</p>}
          <h1>Staff sign-in</h1>
          <label>Username<input name="username" required autoFocus autoComplete="username" /></label>
          <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
          <button className="btn">Sign in</button>
          {note}
        </form>
      </main>
    </div>
  );
}

function Password({ done }: { done?: () => void }) {
  const { run, note } = useAction();
  return (
    <form className="panel" onSubmit={(e) => { const body = form(e); run(async () => { await api('/auth/password', 'PUT', body); done?.(); }, 'Password changed.'); }}>
      <h2>Change password</h2>
      <label>Current password<input name="current" type="password" required autoComplete="current-password" /></label>
      <label>New password<input name="next" type="password" required minLength={8} autoComplete="new-password" /></label>
      <button className="btn">Change password</button>
      {note}
    </form>
  );
}

function Orders() {
  const { data: orders, reload } = useData<any[]>('/staff/orders');
  const { data: sum, reload: recount } = useData<any>('/staff/overview');
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const { run, note } = useAction();
  const move = (o: any, status: Status) => {
    if (status === 'cancelled' && !confirm(`Cancel order ${o.code}? The items return to stock.`)) return;
    const courier = status === 'dispatched' ? prompt('Courier reference (optional)', '') : '';
    if (courier === null) return;
    run(async () => { await api(`/staff/orders/${o.id}/status`, 'POST', { status, courier }); reload(); recount(); }, `Order ${o.code} updated.`);
  };
  const shown = (orders ?? []).filter((o) => (!filter || o.status === filter) && `${o.code} ${o.name} ${o.phone}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <h1>Orders</h1>
      {sum && (
        <div className="stats">
          <div><b>{sum.counts.new ?? 0}</b>Awaiting payment</div>
          <div><b>{sum.counts.paid ?? 0}</b>To dispatch</div>
          <div><b>{sum.counts.dispatched ?? 0}</b>Out for delivery</div>
          <div><b>{money(sum.revenue)}</b>Paid sales</div>
        </div>
      )}
      {!!sum?.low.length && <p className="warn">Low stock: {sum.low.map((p: any) => `${p.name} (${p.stock})`).join(', ')}</p>}
      <div className="filters">
        <input type="search" placeholder="Code, name or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Every status</option>
          {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <a className="btn ghost" href="/api/staff/orders.csv">Export CSV</a>
      </div>
      {note}
      {orders && !shown.length && <p className="empty">No orders to show.</p>}
      {shown.map((o) => (
        <article className="panel order" key={o.id}>
          <header><b>{o.code}</b><span className={`status ${o.status}`}>{STATUSES[o.status as Status]}</span><time>{o.createdAt.slice(0, 16)}</time><strong>{money(o.total)}</strong></header>
          <p>{o.name} · <a href={`https://wa.me/${o.phone.replace(/^0/, '94').replace('+', '')}`} target="_blank" rel="noreferrer">{o.phone}</a> · {o.address}</p>
          <p>{o.items.map((i: any) => `${i.qty} × ${i.name}`).join(', ')}</p>
          {o.note && <p className="muted">Note: {o.note}</p>}
          {o.courier && <p className="muted">Courier: {o.courier}</p>}
          <div className="actions">
            {NEXT[o.status as Status].map((s) => <button key={s} className={s === 'cancelled' ? 'btn ghost' : 'btn'} onClick={() => move(o, s)}>
              {s === 'paid' ? 'Slip checked: mark paid' : s === 'cancelled' ? 'Cancel order' : `Mark ${STATUSES[s].toLowerCase()}`}</button>)}
          </div>
        </article>
      ))}
    </>
  );
}

function Editor({ p, close, changed }: { p?: Product; close: () => void; changed: () => void }) {
  const { run, note } = useAction();
  const save = (e: FormEvent<HTMLFormElement>) => {
    const body: any = form(e);
    body.published = !!body.published;
    run(async () => { await api(p ? `/staff/products/${p.id}` : '/staff/products', p ? 'PUT' : 'POST', body); changed(); if (!p) close(); });
  };
  return (
    <div className="panel">
      <div className="actions"><h2>{p ? p.name : 'New product'}</h2><button className="btn ghost" onClick={close}>Close</button></div>
      <form className="fields" onSubmit={save}>
        {!p && <label>Item code<input name="code" required maxLength={20} /></label>}
        <label>Name<input name="name" defaultValue={p?.name} required maxLength={120} /></label>
        <label>Type<select name="kind" defaultValue={p?.kind}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>Series<select name="series" defaultValue={p?.series}>{SERIES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>Price (Rs)<input name="price" type="number" min="0" step="0.01" defaultValue={p?.price} required /></label>
        <label>Stock<input name="stock" type="number" min="0" defaultValue={p?.stock ?? 0} required /></label>
        <label>Warranty (months)<input name="warranty" type="number" min="0" max="60" defaultValue={p?.warranty ?? 3} required /></label>
        <label className="full">Summary<input name="summary" defaultValue={p?.summary} maxLength={500} /></label>
        <label className="full">Specifications, one per line<textarea name="specs" rows={4} defaultValue={p?.specs.join('\n')} maxLength={1500} /></label>
        <label className="check"><input type="checkbox" name="published" defaultChecked={p?.published ?? true} />Show in the store</label>
        <button className="btn">Save</button>
      </form>
      {p && (
        <div className="thumbs">
          {p.photos.map((f) => <button key={f.id} title="Remove photo" onClick={() => confirm('Remove this photo?') && run(async () => { await api(`/staff/photos/${f.id}`, 'DELETE'); changed(); }, 'Photo removed.')}><img src={photo(f)} alt="" /><i>×</i></button>)}
          <label className="btn ghost">Add photo<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const body = new FormData();
            body.set('photo', file);
            run(async () => { await api(`/staff/products/${p.id}/photos`, 'POST', body); changed(); }, 'Photo added.');
            e.target.value = '';
          }} /></label>
        </div>
      )}
      {note}
    </div>
  );
}

function Products() {
  const { data: all, reload } = useData<Product[]>('/staff/products');
  const [open, setOpen] = useState<number>();
  const [search, setSearch] = useState('');
  const shown = (all ?? []).filter((p) => `${p.code} ${p.name}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <h1>Products</h1>
      <div className="filters">
        <input type="search" placeholder="Code or name" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className="btn" onClick={() => setOpen(0)}>New product</button>
      </div>
      {open !== undefined && <Editor key={open} p={all?.find((p) => p.id === open)} close={() => setOpen(undefined)} changed={reload} />}
      <div className="table"><table>
        <thead><tr><th /><th>Code</th><th>Name</th><th>Price</th><th>Stock</th><th>Shown</th><th /></tr></thead>
        <tbody>{shown.map((p) => (
          <tr key={p.id}><td><img src={photo(p.photos[0])} alt="" /></td><td>{p.code}</td><td>{p.name}</td><td>{money(p.price)}</td>
            <td className={p.stock <= 2 ? 'warn' : ''}>{p.stock}</td><td>{p.published ? 'Yes' : 'No'}</td>
            <td><button className="btn ghost" onClick={() => { setOpen(p.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button></td></tr>
        ))}</tbody>
      </table></div>
    </>
  );
}

const SETTING_LABELS = { shopEmail: 'Shop email (order and message alerts)',
  whatsapp: 'WhatsApp number with country code', contactPhone: 'Contact phone', accountName: 'Bank account name',
  accountNumber: 'Account number', bankName: 'Bank', bankBranch: 'Branch', deliveryFee: 'Delivery fee (Rs)',
};

interface Message { id: number; name: string; email: string; phone: string; topic: string; orderCode: string; body: string; handled: number; createdAt: string }

function Messages() {
  const { data, reload } = useData<Message[]>('/staff/messages');
  const { run, note } = useAction();
  return (
    <>
      <h1>Messages</h1>
      {note}
      {data && !data.length && <p className="empty">No messages yet.</p>}
      {data?.map((m) => (
        <article key={m.id} className="panel order">
          <header><b>{m.topic}</b>{m.orderCode && <span className="status">Order {m.orderCode}</span>}<span className={m.handled ? 'status delivered' : 'status new'}>{m.handled ? 'Answered' : 'Waiting'}</span><span className="muted">{m.createdAt}</span></header>
          <p>{m.name} · <a href={`mailto:${m.email}?subject=${encodeURIComponent(`DroneClub: ${m.topic}`)}`}>{m.email}</a>{m.phone && ` · ${m.phone}`}</p>
          <p>{m.body}</p>
          <button className="btn ghost" onClick={() => run(async () => { await api(`/staff/messages/${m.id}`, 'POST', { handled: !m.handled }); reload(); }, '')}>{m.handled ? 'Mark as waiting' : 'Mark as answered'}</button>
        </article>
      ))}
    </>
  );
}

function Settings() {
  const { data } = useData<Record<string, string>>('/staff/settings');
  const { run, note } = useAction();
  return (
    <>
      <h1>Settings</h1>
      {data && (
        <form className="panel fields" onSubmit={(e) => { const body = form(e); run(() => api('/staff/settings', 'PUT', body)); }}>
          {Object.entries(SETTING_LABELS).map(([k, v]) => <label key={k}>{v}<input name={k} defaultValue={data[k]} required={k !== 'shopEmail'} type={k === 'shopEmail' ? 'email' : 'text'} maxLength={100} /></label>)}
          <button className="btn">Save</button>
          {note}
        </form>
      )}
      <Password />
    </>
  );
}

export function Staff({ user, reload }: { user?: User | null; reload: () => void }) {
  const go = useNavigate();
  if (user === undefined) return <div className="login" />;
  if (!user) return <Login done={reload} />;
  const out = async () => {
    await api('/auth/logout', 'POST');
    go('/staff', { replace: true, state: { signedOut: true } });
    reload();
  };
  return (
    <div className="office">
      <header className="top">
        <Link to="/staff" className="brand"><img src="/icon.svg" alt="" />Drone<b>Club</b><small>Dashboard</small></Link>
        {!user.mustChange && (
          <nav className="tabs">
            <NavLink to="/staff" end>Orders</NavLink>
            <NavLink to="/staff/products">Products</NavLink>
            <NavLink to="/staff/messages">Messages</NavLink>
            <NavLink to="/staff/settings">Settings</NavLink>
          </nav>
        )}
        <nav>
          <Link to="/">View store</Link>
          <span className="who">{user.username}</span>
          <button onClick={out}>Sign out</button>
        </nav>
      </header>
      <main className="page">
        {user.mustChange ? <><p className="warn">Change the temporary password to continue.</p><Password done={reload} /></> : (
          <Routes>
            <Route path="/staff" element={<Orders />} />
            <Route path="/staff/products" element={<Products />} />
            <Route path="/staff/messages" element={<Messages />} />
            <Route path="/staff/settings" element={<Settings />} />
          </Routes>
        )}
      </main>
    </div>
  );
}
