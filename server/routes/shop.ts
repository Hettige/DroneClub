// Public store: no sign-in. Nothing here may expose other customers' details.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { db, transaction } from '../db.ts';
import { config, root } from '../config.ts';
import { inbox, products, settings } from '../store.ts';
import { mail } from '../mail.ts';
import { email, fail, id, phone, text } from '../util.ts';
import { money } from '../../shared/constants.ts';

export const shop = Router();

shop.get('/info', async (_req, res) => {
  const s = await settings();
  res.json({ ...s, deliveryFee: Number(s.deliveryFee) || 0, demo: config.demoData });
});

shop.get('/products', async (_req, res) => { res.json(await products('published=1')); });

shop.get('/photo/:id', async (req, res) => {
  const row = await db.one('SELECT file FROM product_images WHERE id=?', [id(req.params.id)]);
  if (!row) fail(404, 'No picture.');
  const name = path.basename(row.file);
  const uploaded = path.join(config.uploadDir, name);
  res.set('Cache-Control', 'public, max-age=86400');
  res.sendFile(fs.existsSync(uploaded) ? uploaded : path.join(root, 'server', 'demo-images', name));
});

const recent = new Map<string, number[]>();
/** At most five orders in ten minutes from one address. */
function limit(key: string) {
  const since = Date.now() - 10 * 60_000;
  const times = (recent.get(key) ?? []).filter((t) => t > since);
  if (times.length >= 5) fail(429, 'Too many orders just now. Please try again later.');
  recent.set(key, [...times, Date.now()]);
}

shop.post('/orders', async (req, res) => {
  const name = text(req.body?.name, 'Your name', 100);
  const number = phone(req.body.phone);
  const to = email(req.body.email);
  if (!to) fail(400, 'Enter your email address. Your order updates are sent there.');
  const address = text(req.body.address, 'Delivery address', 300);
  const note = text(req.body.note, 'Note', 500, false);
  const wanted = new Map<number, number>();
  for (const item of Array.isArray(req.body.items) ? req.body.items.slice(0, 30) : []) {
    const qty = Number(item?.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) fail(400, 'Order between 1 and 10 of each item.');
    wanted.set(id(item.id), qty);
  }
  if (!wanted.size) fail(400, 'Your cart is empty.');
  limit(`order ${req.ip}`);
  const info = await settings();
  const fee = Math.max(0, Number(info.deliveryFee) || 0);
  const code = crypto.randomBytes(4).toString('hex').toUpperCase();
  const total = await transaction(async (tx) => {
    let cents = Math.round(fee * 100);
    const lines: [number, number, number][] = [];
    // Locking in id order stops two customers taking the last unit, without deadlocks.
    for (const [productId, qty] of [...wanted].sort((a, b) => a[0] - b[0])) {
      const p = await tx.one('SELECT name, price, stock FROM products WHERE id=? AND published=1 FOR UPDATE', [productId]);
      if (!p) fail(409, 'An item in your cart is no longer sold.');
      if (p.stock < qty) fail(409, `Only ${p.stock} of ${p.name} left.`);
      await tx.run('UPDATE products SET stock=stock-? WHERE id=?', [qty, productId]);
      cents += Math.round(p.price * 100) * qty;
      lines.push([productId, qty, p.price]);
    }
    const order = await tx.run('INSERT INTO orders (code,name,phone,email,address,note,delivery_fee,total) VALUES (?,?,?,?,?,?,?,?)',
      [code, name, number, to, address, note, fee, cents / 100]);
    for (const line of lines) await tx.run('INSERT INTO order_items VALUES (?,?,?,?)', [order.insertId, ...line]);
    return cents / 100;
  });
  mail(to, `order ${code} received`, `Thank you, ${name}. Your order ${code} totals ${money(total)} including delivery.\n\nTransfer the amount to ${info.accountName}, ${info.bankName} (${info.bankBranch}), account ${info.accountNumber}. Then send the payment slip with your order code on WhatsApp to +${info.whatsapp}.\n\nTrack your order: ${config.appUrl}/track`);
  const placed = await db.all('SELECT p.name, p.stock, i.qty FROM order_items i JOIN products p ON p.id=i.product_id JOIN orders o ON o.id=i.order_id WHERE o.code=?', [code]);
  const low = placed.filter((i) => i.stock <= 2).map((i) => `${i.name} (${i.stock} left)`);
  mail(inbox(info), `new order ${code}, ${money(total)}`, `${name}\n${number}\n${to}\n${address}\n${note ? `Note: ${note}\n` : ''}\n${placed.map((i) => `${i.qty} x ${i.name}`).join('\n')}${low.length ? `\n\nLow stock: ${low.join(', ')}` : ''}\n\nOpen the dashboard: ${config.appUrl}/staff`);
  res.status(201).json({ code, total });
});

shop.post('/contact', async (req, res) => {
  const name = text(req.body?.name, 'Your name', 100);
  const from = email(req.body.email);
  if (!from) fail(400, 'Enter your email address so that we can reply.');
  const number = req.body.phone ? phone(req.body.phone) : '';
  const topic = text(req.body.topic, 'Subject', 60);
  const orderCode = text(req.body.code, 'Order code', 8, false).toUpperCase();
  const message = text(req.body.message, 'Message', 1500);
  limit(`contact ${req.ip}`);
  await db.run('INSERT INTO messages (name,email,phone,topic,order_code,body) VALUES (?,?,?,?,?,?)', [name, from, number, topic, orderCode, message]);
  mail(inbox(await settings()), `message: ${topic.replace(/[\r\n]+/g, ' ')}`, `From ${name} <${from}> ${number}\n${orderCode ? `Order ${orderCode}\n` : ''}\n${message}`);
  // The acknowledgement repeats nothing that was typed, so the form cannot be used to send text to strangers.
  mail(from, 'we have your message', 'Thank you for contacting DroneClub. We have your message and will reply to this address.');
  res.status(201).json({ ok: true });
});

/** Needs both the order code and the phone number used to place it. */
shop.get('/track', async (req, res) => {
  const code = text(req.query.code, 'Order code', 8).toUpperCase();
  const order = await db.one(`SELECT id, code, status, total, delivery_fee AS deliveryFee, courier, created_at AS createdAt
    FROM orders WHERE code=? AND phone=?`, [code, phone(req.query.phone)]);
  if (!order) fail(404, 'No order matches that code and phone number.');
  const items = await db.all('SELECT p.name, i.qty, i.price FROM order_items i JOIN products p ON p.id=i.product_id WHERE i.order_id=?', [order.id]);
  const { id: _id, ...rest } = order;
  res.json({ ...rest, items });
});
