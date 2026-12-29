import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { config } from './config.ts';
import { db } from './db.ts';
import { fail, text } from './util.ts';
import { passwordProblem } from '../shared/constants.ts';

const scrypt = promisify(crypto.scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
const HOURS = 8;
const COOKIE = 'dc_session';

export async function hashPassword(password: string) {
  const salt = crypto.randomBytes(16);
  return `${salt.toString('hex')}:${(await scrypt(password, salt, 64)).toString('hex')}`;
}
async function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  return crypto.timingSafeEqual(await scrypt(password, Buffer.from(salt, 'hex'), 64), Buffer.from(hash, 'hex'));
}

const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
const readToken = (req: Request) =>
  req.headers.cookie?.split(';').map((c) => c.trim().split('=')).find(([k]) => k === COOKIE)?.[1];

const current = async (req: Request) => {
  const token = readToken(req);
  return token ? db.one(`SELECT u.id, u.username, u.must_change AS mustChange FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>?`, [sha(token), Date.now()]) : undefined;
};

export async function requireStaff(req: Request, _res: Response, next: NextFunction) {
  const user = await current(req);
  if (!user) fail(401, 'Please sign in.');
  if (user.mustChange) fail(403, 'Change your temporary password first.');
  next();
}

export const auth = Router();
const attempts = new Map<string, { count: number; until: number }>();

auth.post('/login', async (req, res) => {
  const username = text(req.body?.username, 'Username', 40).toLowerCase();
  const password = String(req.body?.password ?? '');
  const key = `${req.ip}|${username}`;
  const entry = attempts.get(key);
  if (entry && entry.count >= 5 && entry.until > Date.now()) fail(429, 'Too many attempts. Try again in 5 minutes.');
  const row = await db.one('SELECT id, username, password_hash AS hash, must_change AS mustChange FROM users WHERE username=?', [username]);
  if (!row || password.length > 200 || !(await verifyPassword(password, row.hash))) {
    attempts.set(key, { count: entry && entry.until > Date.now() ? entry.count + 1 : 1, until: Date.now() + 5 * 60_000 });
    fail(401, 'Incorrect username or password.');
  }
  attempts.delete(key);
  const token = crypto.randomBytes(32).toString('hex');
  await db.run('DELETE FROM sessions WHERE expires_at < ?', [Date.now()]);
  await db.run('INSERT INTO sessions VALUES (?,?,?)', [sha(token), row.id, Date.now() + HOURS * 3600_000]);
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: config.appUrl.startsWith('https:'), maxAge: HOURS * 3600_000 });
  res.json({ username: row.username, mustChange: !!row.mustChange });
});

auth.post('/logout', async (req, res) => {
  const token = readToken(req);
  if (token) await db.run('DELETE FROM sessions WHERE token_hash=?', [sha(token)]);
  res.clearCookie(COOKIE);
  res.json({ ok: true });
});

auth.get('/me', async (req, res) => {
  const user = await current(req);
  res.json(user ? { username: user.username, mustChange: !!user.mustChange } : null);
});

auth.put('/password', async (req, res) => {
  const user = await current(req);
  if (!user) fail(401, 'Please sign in.');
  const next = String(req.body?.next ?? '');
  const problem = passwordProblem(next);
  if (problem) fail(400, problem);
  const row = await db.one('SELECT password_hash AS hash FROM users WHERE id=?', [user.id]);
  if (!(await verifyPassword(String(req.body.current ?? ''), row.hash))) fail(400, 'The current password is incorrect.');
  await db.run('UPDATE users SET password_hash=?, must_change=0 WHERE id=?', [await hashPassword(next), user.id]);
  await db.run('DELETE FROM sessions WHERE user_id=? AND token_hash<>?', [user.id, sha(readToken(req)!)]);
  res.json({ ok: true });
});
