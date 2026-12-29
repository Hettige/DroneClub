import { Link } from 'react-router-dom';
import type { Info } from '../App.tsx';
import { storeLink } from './Header.tsx';
import { Icon } from './Icon.tsx';
import { money, SERIES } from '../../../shared/constants.ts';

export const wa = (number: string, message = '') => `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ''}`;

export function Footer({ info }: { info?: Info }) {
  return (
    <footer className="site">
      <div className="cta">
        <div><span className="eyebrow">Need a hand?</span><h2>Not sure which part fits your drone?</h2><p>Send us the model and a photo. We will tell you what you need.</p></div>
        <div className="actions">
          {info && <a className="btn whatsapp" href={wa(info.whatsapp, 'Hello, I need help finding a part for my drone.')} target="_blank" rel="noreferrer">Chat on WhatsApp</a>}
          <Link className="btn ghost" to="/contact">Send a message</Link>
        </div>
      </div>
      <ul className="trust">
        <li><Icon name="truck" /><b>Delivered to you</b>{info ? `${money(info.deliveryFee)} flat fee` : 'Flat fee'}</li>
        <li><Icon name="bank" /><b>Bank transfer</b>No card details needed</li>
        <li><Icon name="mail" /><b>Email updates</b>At every step</li>
        <li><Icon name="shield" /><b>Warranty</b>On the product page</li>
      </ul>
      <div className="cols">
        <div className="about">
          <span className="brand"><img src="/icon.svg" alt="" />Drone<b>Club</b></span>
          <p>Drones, accessories and spare parts from Kandy, delivered to your door. Online only, with payment by bank transfer.</p>
          {info && (
            <ul>
              <li><Icon name="pin" />Kandy, Sri Lanka</li>
              <li><Icon name="chat" /><a href={wa(info.whatsapp)} target="_blank" rel="noreferrer">+{info.whatsapp}</a></li>
              <li><Icon name="phone" /><a href={`tel:${info.contactPhone.replace(/\s/g, '')}`}>{info.contactPhone}</a></li>
              {info.shopEmail && <li><Icon name="mail" /><a href={`mailto:${info.shopEmail}`}>{info.shopEmail}</a></li>}
            </ul>
          )}
        </div>
        <div>
          <h4>Shop</h4>
          <Link to={storeLink('drone')}>Drones</Link>
          <Link to={storeLink('accessory')}>Spare parts</Link>
          <Link to="/store">All products</Link>
          <Link to="/cart">Your cart</Link>
        </div>
        <div>
          <h4>Help</h4>
          <Link to="/track">Track your order</Link>
          <Link to="/contact#faq">Common questions</Link>
          <Link to="/contact">Contact us</Link>
          <Link to="/contact#map">Where we are</Link>
        </div>
        <div>
          <h4>Company</h4>
          <Link to="/#about">About us</Link>
          <Link to="/#how">How ordering works</Link>
          <Link to="/staff">Staff sign-in</Link>
        </div>
      </div>
      <div className="seriesrow"><span>Parts for</span>{SERIES.map((s) => <Link key={s} to={storeLink('accessory', s)}>{s}</Link>)}</div>
      <p className="mark" aria-hidden="true">DRONECLUB</p>
      <div className="legal">
        <span>Built by Mithun Hettige as a degree project. Not affiliated with or endorsed by DJI. Product names and photographs belong to their owners.</span>
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Back to top ↑</button>
      </div>
    </footer>
  );
}
