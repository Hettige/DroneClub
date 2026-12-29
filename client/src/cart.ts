import { useSyncExternalStore } from 'react';

export type Cart = Record<number, number>;
const KEY = 'droneclub-cart';
const read = (): Cart => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; }
};
let cart = read();
const listeners = new Set<() => void>();

/** Sets the quantity of a product. Zero removes it. */
export function setQty(id: number, qty: number) {
  const next = { ...cart };
  if (qty > 0) next[id] = Math.min(10, qty); else delete next[id];
  cart = next;
  localStorage.setItem(KEY, JSON.stringify(cart));
  listeners.forEach((l) => l());
}
export const clearCart = () => Object.keys(cart).forEach((id) => setQty(Number(id), 0));
export const useCart = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => cart);
