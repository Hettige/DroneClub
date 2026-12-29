import fs from 'node:fs';
import path from 'node:path';
import { db } from './db.ts';
import { hashPassword } from './auth.ts';
import { config, root } from './config.ts';
import { DEFAULTS } from './store.ts';

/** Local demonstration password. Set DEMO_DATA=0 before real use. */
export const DEMO_PASSWORD = 'Demo@1234';

export async function seed() {
  if ((await db.one('SELECT COUNT(*) AS n FROM users')).n) return;
  await db.run('INSERT INTO users (username,password_hash,must_change) VALUES (?,?,?)',
    ['admin', await hashPassword(DEMO_PASSWORD), config.demoData ? 0 : 1]);
  for (const [name, value] of Object.entries(DEFAULTS)) await db.run('INSERT IGNORE INTO settings VALUES (?,?)', [name, value]);
  if (!config.demoData) return;
  const catalogue = JSON.parse(fs.readFileSync(path.join(root, 'server', 'catalogue.json'), 'utf8'));
  for (const p of catalogue) {
    const added = await db.run('INSERT INTO products (code,kind,series,name,price,stock,warranty,summary,specs) VALUES (?,?,?,?,?,?,?,?,?)',
      [p.code, p.kind, p.series, p.name, p.price, p.stock, p.warranty, p.summary, p.specs.join('\n')]);
    for (const file of p.photos) await db.run('INSERT INTO product_images (product_id,file) VALUES (?,?)', [added.insertId, file]);
  }
}
