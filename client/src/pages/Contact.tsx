import { useState } from 'react';
import { api } from '../api.ts';
import type { Info } from '../App.tsx';
import { wa } from '../components/Footer.tsx';
import { Icon } from '../components/Icon.tsx';
import { money } from '../../../shared/constants.ts';

export function Contact({ info }: { info?: Info }) {
  const [state, setState] = useState<'ready' | 'sending' | 'sent'>('ready');
  const [error, setError] = useState('');
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setState('sending');
    setError('');
    try {
      await api('/shop/contact', 'POST', Object.fromEntries(new FormData(form)));
      form.reset();
      setState('sent');
    } catch (x) {
      setError((x as Error).message);
      setState('ready');
    }
  };
  return (
    <main>
      <section className="banner tall">
        <span className="eyebrow">Contact us</span>
        <h1>Let's get you flying.</h1>
        <p>Ask about a drone, a part that fits it, or an order you have placed.</p>
      </section>

      {info && (
        <div className="reach">
          <a href={wa(info.whatsapp, 'Hello DroneClub,')} target="_blank" rel="noreferrer"><Icon name="chat" /><b>WhatsApp</b><span>+{info.whatsapp}</span><small>Quick questions and payment slips</small></a>
          <a href={`tel:${info.contactPhone.replace(/\s/g, '')}`}><Icon name="phone" /><b>Phone</b><span>{info.contactPhone}</span><small>Speak to us</small></a>
          {info.shopEmail
            ? <a href={`mailto:${info.shopEmail}`}><Icon name="mail" /><b>Email</b><span>{info.shopEmail}</span><small>Orders and warranty</small></a>
            : <a href="#write"><Icon name="mail" /><b>Email</b><span>Use the form below</span><small>We reply to your address</small></a>}
          <a href="#map"><Icon name="pin" /><b>Location</b><span>Kandy, Sri Lanka</span><small>Online shop, no walk-in counter</small></a>
        </div>
      )}

      <div className="page contact">
        <form className="panel" id="write" onSubmit={send}>
          <h2>Write to us</h2>
          <p className="muted">Your message reaches us by email and we reply to yours.</p>
          {state === 'sent' && <p className="sent" role="status">Thank you. Your message has been received.</p>}
          <div className="fields">
            <label>Your name<input name="name" required maxLength={100} autoComplete="name" /></label>
            <label>Email<input name="email" type="email" required maxLength={120} autoComplete="email" /></label>
            <label>Phone (optional)<input name="phone" type="tel" maxLength={20} autoComplete="tel" /></label>
            <label>Order code (optional)<input name="code" maxLength={8} /></label>
            <label className="full">Subject<select name="topic"><option>Which part do I need?</option><option>Which drone should I buy?</option><option>About my order</option><option>Warranty</option><option>Something else</option></select></label>
            <label className="full">Message<textarea name="message" rows={6} required maxLength={1500} /></label>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send message'}</button>
        </form>
        <div>
          <aside className="slip">
            <h3>Paid for an order?</h3>
            <p>Send the bank slip on WhatsApp with your order code. Everything else about the order reaches you by email.</p>
            {info && <a className="btn whatsapp" href={wa(info.whatsapp, 'Hello DroneClub, here is my payment slip for order ')} target="_blank" rel="noreferrer">Send a payment slip</a>}
          </aside>
          <h2 id="faq">Common questions</h2>
          {[
            ['How do I pay?', 'Place your order, transfer the total to the bank account shown with it, and send us the slip on WhatsApp with your order code. There is no card payment.'],
            ['Which emails will I get?', 'One when you place the order, then one when the payment is confirmed, when the parcel is dispatched and when it is delivered.'],
            ['What does delivery cost?', info ? `A flat ${money(info.deliveryFee)} for each order.` : 'A flat fee for each order.'],
            ['Can I visit or collect?', 'No. We are an online shop in Kandy and every order is delivered.'],
            ['How do I follow my order?', 'Open Track order and enter your order code and the phone number you used.'],
            ['Is there a warranty?', 'Each product page shows its warranty period.'],
          ].map(([q, a]) => <details key={q} className="faq"><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </div>

      <section className="map" id="map">
        <iframe title="Map of Kandy, Sri Lanka" src="https://maps.google.com/maps?q=Kandy%2C%20Sri%20Lanka&z=13&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        <div>
          <Icon name="pin" />
          <b>Based in Kandy</b>
          <p>We pack and send orders from here. There is no walk-in shop, so please order online.</p>
          <a href="https://www.google.com/maps/search/?api=1&query=Kandy%2C%20Sri%20Lanka" target="_blank" rel="noreferrer">Open in Google Maps →</a>
        </div>
      </section>
    </main>
  );
}
