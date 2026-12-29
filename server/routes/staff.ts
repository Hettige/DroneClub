import { Router } from 'express';
import { db, transaction } from '../db.ts';
import { DEFAULTS, products, settings } from '../store.ts';
import { mail } from '../mail.ts';
import { removeImage, saveImage, upload } from '../upload.ts';
import { amount, email, fail, id, text, whole } from '../util.ts';
import { KINDS, NEXT, SERIES, STATUSES, money } from '../../shared/constants.ts';
import type { Status } from '../../shared/constants.ts';

export const staff = Router();

const orderColumns = `id, code, name, phone, email, address, note, status, courier, delivery_fee AS deliveryFee, total, created_at AS createdAt`;

async function orders(where = '1', params: unknown[] = []) {
  const rows = await db.all(`SELECT ${orderColumns} FROM orders WHERE ${where} ORDER BY id DESC LIMIT 500`, params);
  if (!rows.length) return [];
  const items = await db.all(`SELECT i.order_id AS orderId, p.name, i.qty, i.price FROM order_items i
    JOIN products p ON p.id=i.product_id WHERE i.order_id IN (?)`, [rows.map((o) => o.id)]);
  return rows.map((o) => ({ ...o, items: items.filter((i) => i.orderId === o.id) }));
}

staff.get('/overview', async (_req, res) => {
  const counts = await db.all<{ status: Status; n: number }>('SELECT status, COUNT(*) AS n FROM orders GROUP BY status');
  const revenue = await db.one(`SELECT COALESCE(SUM(total),0) AS total FROM orders WHERE status IN ('paid','dispatched','delivered')`);
  res.json({
    counts: Object.fromEntries(counts.map((c) => [c.status, c.n])), revenue: Number(revenue!.total),
    low: await db.all('SELECT name, stock FROM products WHERE published=1 AND stock<=2 ORDER BY stock, name'),
  });
});

staff.get('/orders', async (_req, res) => { res.json(await orders()); });

staff.get('/orders.csv', async (_req, res) => {
  // A leading quote stops spreadsheet programs from running a customer's text as a formula.
  const cell = (v: unknown) => `"${String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`;
  const rows = (await orders()).map((o) => [o.code, o.createdAt, STATUSES[o.status as Status], o.name, o.phone, o.address,
    o.items.map((i: any) => `${i.qty} x ${i.name}`).join('; '), o.total]);
  res.type('text/csv').attachment('orders.csv')
    .send('\ufeff' + [['Order', 'Placed', 'Status', 'Customer', 'Phone', 'Address', 'Items', 'Total'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n'));
});

staff.post('/orders/:id/status', async (req, res) => {
  const orderId = id(req.params.id);
  const status = req.body?.status as Status;
  const courier = text(req.body.courier, 'Courier reference', 100, false);
  const order = await transaction(async (tx) => {
    const o = await tx.one(`SELECT ${orderColumns} FROM orders WHERE id=? FOR UPDATE`, [orderId]);
    if (!o) fail(404, 'Order not found.');
    if (!NEXT[o.status as Status].includes(status)) fail(409, 'The order cannot move to that status.');
    await tx.run('UPDATE orders SET status=?, courier=IF(?=\'\', courier, ?) WHERE id=?', [status, courier, courier, orderId]);
    if (status === 'cancelled')
      await tx.run('UPDATE products p JOIN order_items i ON i.product_id=p.id SET p.stock=p.stock+i.qty WHERE i.order_id=?', [orderId]);
    return o;
  });
  mail(order.email, `order ${order.code}: ${STATUSES[status].toLowerCase()}`,
    `Dear ${order.name},\n\nYour order ${order.code} (${money(order.total)}) is now: ${STATUSES[status]}.${courier ? `\nCourier reference: ${courier}` : ''}`);
  res.json({ ok: true });
});

staff.get('/products', async (_req, res) => { res.json(await products()); });

const fields = (b: any) => {
  if (!(b.kind in KINDS)) fail(400, 'Choose a product type.');
  if (!SERIES.includes(b.series)) fail(400, 'Choose a drone series.');
  return [b.kind, b.series, text(b.name, 'Name', 120), amount(b.price, 'price'), whole(b.stock, 'Stock'), whole(b.warranty, 'Warranty', 60),
    text(b.summary, 'Summary', 500, false), text(b.specs, 'Specifications', 1500, false).replaceAll('\r', ''), b.published ? 1 : 0];
};

staff.post('/products', async (req, res) => {
  const values = fields(req.body ?? {});
  const code = text(req.body.code, 'Item code', 20).toUpperCase();
  if (await db.one('SELECT 1 AS x FROM products WHERE code=?', [code])) fail(409, 'That item code is already used.');
  const added = await db.run('INSERT INTO products (kind,series,name,price,stock,warranty,summary,specs,published,code) VALUES (?,?,?,?,?,?,?,?,?,?)', [...values, code]);
  res.status(201).json({ id: added.insertId });
});

staff.put('/products/:id', async (req, res) => {
  const done = await db.run('UPDATE products SET kind=?,series=?,name=?,price=?,stock=?,warranty=?,summary=?,specs=?,published=? WHERE id=?',
    [...fields(req.body ?? {}), id(req.params.id)]);
  if (!done.affectedRows) fail(404, 'Product not found.');
  res.json({ ok: true });
});

staff.post('/products/:id/photos', upload.single('photo'), async (req, res) => {
  const productId = id(req.params.id);
  if (!(await db.one('SELECT 1 AS x FROM products WHERE id=?', [productId]))) fail(404, 'Product not found.');
  if ((await db.one('SELECT COUNT(*) AS n FROM product_images WHERE product_id=?', [productId])).n >= 8) fail(400, 'A product can have eight photos.');
  if (!req.file) fail(400, 'Choose a picture.');
  await db.run('INSERT INTO product_images (product_id,file) VALUES (?,?)', [productId, await saveImage(req.file)]);
  res.status(201).json({ ok: true });
});

staff.delete('/photos/:id', async (req, res) => {
  const row = await db.one('SELECT file FROM product_images WHERE id=?', [id(req.params.id)]);
  if (!row) fail(404, 'No picture.');
  await db.run('DELETE FROM product_images WHERE id=?', [id(req.params.id)]);
  removeImage(row.file);
  res.json({ ok: true });
});

staff.get('/messages', async (_req, res) => {
  res.json(await db.all(`SELECT id, name, email, phone, topic, order_code AS orderCode, body, handled, created_at AS createdAt
    FROM messages ORDER BY handled, id DESC LIMIT 200`));
});

staff.post('/messages/:id', async (req, res) => {
  const done = await db.run('UPDATE messages SET handled=? WHERE id=?', [req.body?.handled ? 1 : 0, id(req.params.id)]);
  if (!done.affectedRows) fail(404, 'Message not found.');
  res.json({ ok: true });
});

staff.get('/settings', async (_req, res) => { res.json(await settings()); });

staff.put('/settings', async (req, res) => {
  const b = req.body ?? {};
  const values: Record<string, string> = Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, text(b[k], k, 100, k !== 'shopEmail')]));
  values.shopEmail = email(values.shopEmail);
  if (!/^\d{9,15}$/.test(values.whatsapp)) fail(400, 'Enter the WhatsApp number with its country code, digits only.');
  amount(values.deliveryFee, 'delivery fee');
  for (const [name, value] of Object.entries(values)) await db.run('REPLACE INTO settings VALUES (?,?)', [name, value]);
  res.json({ ok: true });
});
