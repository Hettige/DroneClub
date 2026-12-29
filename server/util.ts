export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
export function fail(status: number, message: string): never { throw new HttpError(status, message); }

export function text(value: unknown, label: string, max = 150, required = true): string {
  const s = typeof value === 'string' ? value.trim() : '';
  if (required && !s) fail(400, `${label} is required.`);
  if (s.length > max) fail(400, `${label} must be at most ${max} characters.`);
  return s;
}
export function whole(value: unknown, label: string, max = 100_000): number {
  const n = Number(value);
  if (value === '' || !Number.isInteger(n) || n < 0 || n > max) fail(400, `${label} must be a whole number from 0 to ${max}.`);
  return n;
}
export function amount(value: unknown, label: string): number {
  const n = Number(value);
  if (value === '' || !Number.isFinite(n) || n < 0 || n > 100_000_000) fail(400, `Enter a valid ${label}.`);
  return Math.round(n * 100) / 100;
}
export function id(value: unknown): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) fail(404, 'Record not found.');
  return n;
}
export function email(value: unknown): string {
  const s = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (s && (s.length > 120 || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(s))) fail(400, 'Enter a valid email address.');
  return s;
}
export function phone(value: unknown): string {
  const s = text(value, 'Phone number', 20).replace(/[\s-]/g, '');
  if (!/^\+?\d{9,15}$/.test(s)) fail(400, 'Enter a valid phone number.');
  return s;
}
