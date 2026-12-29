import nodemailer from 'nodemailer';
import { config } from './config.ts';

type Send = (mail: { from: string; to: string; subject: string; text: string }) => Promise<unknown>;
let send: Send | null = null;
/** Replaced by the tests so that nothing leaves the machine. */
export const setSender = (s: Send) => { send = s; };

/** Sends a plain-text message when email is configured. A failure is logged and never blocks an order. */
export function mail(to: string, subject: string, body: string) {
  if (!to || (!config.smtp.host && !send)) return;
  if (!send) {
    const { host, port, user, password } = config.smtp;
    const smtp = nodemailer.createTransport({ host, port, secure: port === 465, auth: user ? { user, pass: password } : undefined });
    send = (m) => smtp.sendMail(m);
  }
  send({ from: config.smtp.from, to, subject: `DroneClub: ${subject}`, text: body }).catch((e) => console.error(`Email failed: ${e.message}`));
}
