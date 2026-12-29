export const STATUSES = { new: 'Awaiting payment', paid: 'Payment confirmed', dispatched: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' } as const;
export type Status = keyof typeof STATUSES;
/** The statuses an order may move to from its current one. */
export const NEXT: Record<Status, Status[]> = { new: ['paid', 'cancelled'], paid: ['dispatched', 'cancelled'], dispatched: ['delivered'], delivered: [], cancelled: [] };

export const SERIES = ['Tello', 'Spark', 'Mavic Air', 'Mavic Pro', 'Phantom 3', 'Phantom 4', 'Inspire 2', 'Matrice 200', 'Agras MG-1'];
export const KINDS = { drone: 'Drone', accessory: 'Accessory or spare part' } as const;
export type Kind = keyof typeof KINDS;

export interface Product {
  id: number; code: string; kind: Kind; series: string; name: string; price: number; stock: number;
  warranty: number; summary: string; specs: string[]; published: boolean; photos: { id: number }[];
}

export const money = (n: number) => `Rs\u00a0${n.toLocaleString('en-LK', { maximumFractionDigits: 2 })}`;
export const passwordProblem = (p: string) =>
  p.length < 8 || p.length > 100 || !/[a-z]/i.test(p) || !/\d/.test(p) ? 'Use at least 8 characters with letters and numbers.' : '';
