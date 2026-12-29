import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { photo } from '../api.ts';
import type { Info } from '../App.tsx';
import { Card } from '../components/Card.tsx';
import { storeLink } from '../components/Header.tsx';
import { Icon } from '../components/Icon.tsx';
import { LEVELS } from '../levels.ts';
import { money, SERIES } from '../../../shared/constants.ts';
import type { Product } from '../../../shared/constants.ts';

const SERVICES = [
  ['box', 'Drones', 'Models from pocket size to farm sprayer, each with price, stock and warranty shown.'],
  ['tool', 'Spare parts', 'Batteries, propellers, motors, gimbal cameras and shells, sorted by the drone they fit.'],
  ['chat', 'Part finding', 'Not sure what fits? Send us the model and a photo.'],
  ['truck', 'Home delivery', 'Every order is delivered. There is no counter to queue at.'],
  ['mail', 'Email updates', 'A confirmation when you order and a message at each step after it.'],
  ['shield', 'Warranty', 'The warranty period is printed on every product page.'],
] as const;

export function Home({ info, products: all, error }: { info?: Info; products: Product[]; error: string }) {
  const drones = all.filter((p) => p.kind === 'drone');
  const parts = all.filter((p) => p.kind === 'accessory');
  const slides = ['Mavic Pro', 'Phantom 4', 'Inspire 2', 'Spark'].flatMap((s) => drones.find((p) => p.series === s) ?? []);
  const [slide, setSlide] = useState(0);
  useEffect(() => {
    if (slides.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setSlide((n) => (n + 1) % slides.length), 5000);
    return () => clearInterval(timer);
  }, [slides.length, slide]);
  const hero = slides[slide % (slides.length || 1)];
  const spotlight = drones.find((p) => p.series === 'Mavic Pro') ?? drones[0];
  const cheapest = (list: Product[]) => Math.min(...list.map((p) => p.price));
  const inSeries = (s: string) => all.filter((p) => p.series === s);

  return (
    <main>
      <section className="hero">
        <div>
          <span className="eyebrow">Drones · Accessories · Spare parts</span>
          <h1>Take the sky<br /><em>home with you.</em></h1>
          <p>From a first flyer to a farm sprayer, with the parts to keep it in the air. Order online and we bring it to your door.</p>
          <div className="actions"><Link to={storeLink('drone')} className="btn">Shop drones</Link><Link to={storeLink('accessory')} className="btn ghost">Find spare parts</Link></div>
          {!!all.length && (
            <ul className="numbers">
              <li><b>{drones.length}</b>drone models</li>
              <li><b>{parts.length}</b>spare parts</li>
              <li><b>{new Set(all.map((p) => p.series)).size}</b>series covered</li>
              <li><b>{all.reduce((n, p) => n + p.stock, 0)}</b>units in stock</li>
            </ul>
          )}
        </div>
        {hero && (
          <div className="slider">
            <Link to={`/product/${hero.id}`} className="heroshot" key={hero.id}>
              <img src={photo(hero.photos[0])} alt={hero.name} />
              <span><b>{hero.name}</b>{money(hero.price)}</span>
            </Link>
            <div className="dots">{slides.map((s, i) => <button key={s.id} className={i === slide ? 'on' : ''} aria-label={`Show ${s.name}`} onClick={() => setSlide(i)} />)}</div>
          </div>
        )}
      </section>

      <ul className="perks">
        <li><Icon name="truck" /><span><b>Home delivery</b>{info ? `A flat ${money(info.deliveryFee)} per order` : 'To your door'}</span></li>
        <li><Icon name="bank" /><span><b>Pay by bank transfer</b>Send the slip on WhatsApp</span></li>
        <li><Icon name="mail" /><span><b>Email updates</b>From order to delivery</span></li>
        <li><Icon name="shield" /><span><b>Warranty</b>Listed on every product</span></li>
      </ul>

      {error && <p className="page error">{error}</p>}

      <section className="page">
        <div className="split">
          {[['drone', 'Drones', drones, 'Camera, cinema and field drones'] as const, ['accessory', 'Spare parts', parts, 'Keep the one you own flying'] as const].map(([kind, title, list, text]) => (
            <Link key={kind} to={storeLink(kind)} className={`big-tile ${kind}`}>
              <div><span className="eyebrow">{text}</span><h2>{title}</h2><p>{list.length ? `${list.length} products from ${money(cheapest(list))}` : ''}</p><b>Browse →</b></div>
              {list.length > 0 && <img src={photo((kind === 'drone' ? list.find((p) => p.series === 'Mavic Air') ?? list[0] : list.find((p) => /batter/i.test(p.name)) ?? list[0]).photos[0])} alt="" />}
            </Link>
          ))}
        </div>

        <div className="heading"><h2>Find your drone</h2><Link to="/store">See everything →</Link></div>
        <div className="levels">
          {LEVELS.map((level) => {
            const models = drones.filter((p) => level.series.includes(p.series)).sort((a, b) => a.price - b.price);
            return (
              <article key={level.title}>
                <h3>{level.title}</h3>
                <p>{level.text}</p>
                <ul>
                  {models.map((p) => (
                    <li key={p.id}><Link to={`/product/${p.id}`}><img src={photo(p.photos[0])} alt="" loading="lazy" /><span>{p.name}<small>{money(p.price)}</small></span></Link></li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      {spotlight && (
        <section className="spotlight">
          <img src={photo(spotlight.photos[0])} alt={spotlight.name} loading="lazy" />
          <div>
            <span className="eyebrow">In the spotlight</span>
            <h2>{spotlight.name}</h2>
            <p>{spotlight.summary}</p>
            <ul>{spotlight.specs.slice(0, 5).map((s) => <li key={s}>{s}</li>)}</ul>
            <p className="price">{money(spotlight.price)}</p>
            <Link to={`/product/${spotlight.id}`} className="btn">View details</Link>
          </div>
        </section>
      )}

      <section className="page">
        <h2 className="center">What we provide</h2>
        <div className="services">
          {SERVICES.map(([icon, title, text]) => <article key={title}><Icon name={icon} /><h3>{title}</h3><p>{text}</p></article>)}
        </div>

        <div className="heading"><h2>Popular drones</h2><Link to={storeLink('drone')}>All drones →</Link></div>
        <div className="grid wide">{slides.slice(0, 3).map((p) => <Card key={p.id} p={p} />)}</div>

        <div className="heading"><h2>Keep it flying</h2><Link to={storeLink('accessory')}>All spare parts →</Link></div>
        <div className="grid">{parts.filter((p) => /batter|propeller/i.test(p.name)).slice(0, 4).map((p) => <Card key={p.id} p={p} />)}</div>

        <div className="heading"><h2>Parts and prices by series</h2><Link to={storeLink('accessory')}>All spare parts →</Link></div>
        <div className="families">
          {SERIES.filter((s) => inSeries(s).length).map((s) => {
            const drone = inSeries(s).find((p) => p.kind === 'drone'), spare = inSeries(s).filter((p) => p.kind === 'accessory');
            return (
              <article key={s}>
                <div className="pic">{drone && <img src={photo(drone.photos[0])} alt="" loading="lazy" />}</div>
                <h3>{s}</h3>
                <dl>
                  <div><dt>Drone</dt><dd>{drone ? money(drone.price) : '–'}</dd></div>
                  <div><dt>{spare.length ? `${spare.length} spare parts` : 'Spare parts'}</dt><dd>{spare.length ? `from ${money(cheapest(spare))}` : 'On request'}</dd></div>
                </dl>
                <div className="links">
                  {drone && <Link to={`/product/${drone.id}`} className="solid">View drone</Link>}
                  {spare.length ? <Link to={storeLink('accessory', s)}>Spare parts</Link> : <Link to="/contact">Ask for a part</Link>}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="band" id="about">
        <div>
          <span className="eyebrow">About us</span>
          <h2>A drone shop without the shop counter.</h2>
          <p>DroneClub sells drones and the parts that keep them flying. We are based in Kandy and sell online: there is no walk-in showroom. You choose, we check your payment and deliver to your home.</p>
          <p>Every listing shows its price in rupees, the stock left and the warranty, so you know what you are buying before you pay.</p>
          <Link to="/contact" className="btn">Talk to us</Link>
        </div>
        <ul className="values">
          <li><b>Parts, not only drones</b>Spares grouped by the model they fit.</li>
          <li><b>A person checks each payment</b>Your order is dispatched once we have matched your slip.</li>
          <li><b>Stock that is real</b>Items are held for your order as soon as you place it.</li>
        </ul>
      </section>

      <section className="page" id="how">
        <h2 className="center">How ordering works</h2>
        <ol className="steps">
          <li><b>Order</b>Fill your cart and give us your address and email. A confirmation is emailed to you.</li>
          <li><b>Transfer</b>Pay into our bank account using your order code.</li>
          <li><b>Send the slip</b>Share the payment slip with us on WhatsApp.</li>
          <li><b>Receive</b>We email you when the payment is confirmed and when the parcel is on its way.</li>
        </ol>
      </section>
    </main>
  );
}
