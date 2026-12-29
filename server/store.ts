import { db } from './db.ts';
import { config } from './config.ts';
import type { Db } from './db.ts';
import type { Product } from '../shared/constants.ts';

export const DEFAULTS = {
  whatsapp: '94700000000', bankName: 'Sample Bank', bankBranch: 'Sample branch', accountName: 'DroneClub (sample account)',
  accountNumber: '0000000000', deliveryFee: '750', contactPhone: '070 000 0000', shopEmail: '',
};
export type Settings = typeof DEFAULTS;

export async function settings(): Promise<Settings> {
  const rows = await db.all<{ name: string; value: string }>('SELECT name, value FROM settings');
  return { ...DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.name, r.value])) };
}

/** Where order and message notifications go: the address in Settings, or the sending account. */
export const inbox = (s: Settings) => s.shopEmail || config.smtp.from;

/** Products with their specifications and photo ids. */
export async function products(where = '1', params: unknown[] = [], conn: Db = db): Promise<Product[]> {
  const rows = await conn.all(`SELECT id, code, kind, series, name, price, stock, warranty, summary, specs, published
    FROM products WHERE ${where} ORDER BY kind DESC, code`, params);
  const images = await conn.all('SELECT id, product_id AS productId FROM product_images ORDER BY id');
  return rows.map((p) => ({ ...p, published: !!p.published, specs: p.specs ? p.specs.split('\n') : [],
    photos: images.filter((i) => i.productId === p.id).map((i) => ({ id: i.id })) }));
}
