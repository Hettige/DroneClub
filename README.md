# DroneClub: online drone store

An online store for DJI drones, accessories and spare parts. There is no walk-in shop and no payment gateway: customers order online, pay by bank transfer, send the slip on WhatsApp and receive the goods at home.

This is a rebuild of a drone store I made individually during my degree.

> Independent student project. Not affiliated with or endorsed by DJI. Product names and photographs belong to their owners. Prices, stock and bank details are sample data.

## What it does

**Customers**
- Browse drones and spare parts, with search, a price slider and filters by drone series
- See photo galleries, specifications and matching spare parts
- Keep a cart and order for home delivery without an account
- Send the payment slip on WhatsApp with the order code filled in
- Track an order with its code and phone number

**Staff**
- Check slips and move orders from paid to dispatched to delivered, or cancel them
- Stock is reserved when an order is placed and returned if it is cancelled
- Add and edit products and photos, with low-stock warnings
- Change the WhatsApp number, bank account and delivery fee
- Export orders to CSV

## Run it

You need [Node.js 24 or later](https://nodejs.org) and MySQL (for example WAMP or XAMPP).

1. Download this repository.
2. Start MySQL.
3. Double-click `start.bat`. The first run installs packages and creates the database with sample products.
4. The store opens at http://localhost:4003.

On other systems: `cp .env.example .env`, then `npm install`, `npm run build` and `npm start`.

**Staff sign-in:** http://localhost:4003/staff, user `admin`, password `Demo@1234`.

## Email notifications

Purchases and messages are notified by email. WhatsApp is used only to contact the shop and to send the payment slip.

| Event | Customer | Shop |
|---|---|---|
| Order placed | Confirmation with bank details | New order alert, with low stock |
| Payment confirmed, dispatched, delivered, cancelled | Status update | |
| Contact form | Acknowledgement | The message (also under *Dashboard → Messages*) |

To switch email on, set these in `.env`:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASSWORD=your-app-password
APP_URL=https://your-site.example
```

For Gmail, turn on 2-Step Verification and create an [app password](https://myaccount.google.com/apppasswords). Restart the app, then enter the shop's address under *Settings*. Without these values the shop still works, and no email is sent.

## Before real use

Set `DEMO_DATA=0` before the first run (the shop starts empty and the administrator must change the password), enter your own bank and WhatsApp details under *Settings*, serve the site over HTTPS and back up the database.

## Built with

React, TypeScript, Vite, Node.js, Express and MySQL.
