import { useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../api.ts';
import type { Info } from '../App.tsx';
import { Payment } from './Cart.tsx';
import { STATUSES, money } from '../../../shared/constants.ts';
import type { Status } from '../../../shared/constants.ts';

const FLOW: Status[] = ['new', 'paid', 'dispatched', 'delivered'];

export function Track({ info }: { info?: Info }) {
  const [order, setOrder] = useState<any>();
  const [error, setError] = useState('');
  const find = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = new URLSearchParams(new FormData(e.currentTarget) as any);
    try { setOrder(await api(`/shop/track?${q}`)); setError(''); } catch (err: any) { setOrder(undefined); setError(err.message); }
  };
  return (
    <main className="page narrow">
      <h1>Track your order</h1>
      <form onSubmit={find} className="panel">
        <label>Order code<input name="code" required maxLength={8} /></label>
        <label>Phone number used to order<input name="phone" type="tel" required maxLength={20} /></label>
        <button className="btn">Find order</button>
        {error && <p className="error">{error}</p>}
      </form>
      {order && (
        <div className="panel">
          <h2>Order {order.code}</h2>
          {order.status === 'cancelled' ? <p className="error">This order was cancelled.</p> : (
            <ol className="progress">{FLOW.map((s, i) => <li key={s} className={i <= FLOW.indexOf(order.status) ? 'done' : ''}>{STATUSES[s]}</li>)}</ol>
          )}
          {order.courier && <p>Courier reference: <b>{order.courier}</b></p>}
          <ul>{order.items.map((i: any) => <li key={i.name}>{i.qty} × {i.name}, {money(i.price * i.qty)}</li>)}</ul>
          <p>Delivery {money(order.deliveryFee)} · <b>Total {money(order.total)}</b></p>
          {order.status === 'new' && info && <Payment info={info} code={order.code} total={order.total} />}
        </div>
      )}
    </main>
  );
}
