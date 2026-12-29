# DroneClub — online drone store

An online store for DJI drones, accessories and spare parts. There is no walk-in shop and no payment gateway: customers
order online, pay by bank transfer, send the payment slip on WhatsApp and receive the goods at home.

**Stack:** React · TypeScript · Vite · Node.js · Express · MySQL

This is a rebuild of a drone store that I made individually during my degree. It is an independent student project and
is not affiliated with or endorsed by DJI. Product names and photographs belong to their owners. Prices, stock and bank
details are sample data.

![Home page](docs/home.jpg)

## Features

**Store**
- Home page with a product slider, level guide (starting out, creating, working), spotlight drone and series cards
- Mega menu on desktop and a slide-out menu on phones
- Search, category and series filters, price slider, sorting, and *Load more* in steps of 20
- Product pages with a photo gallery, specifications, stock, warranty and parts for the same drone
- Cart kept in the browser; ordering needs no account
- Order tracking by order code and phone number
- Contact page with a message form, common questions and a map of Kandy

**Buying and delivery**
- Bank transfer only; no card details are collected
- The payment slip is sent on WhatsApp with the order code
- Flat delivery fee, set by the shop
- Stock is held when an order is placed and returned if it is cancelled

**Staff dashboard**
- Orders: awaiting payment → payment confirmed → out for delivery → delivered, or cancelled, with a courier reference
- Totals for waiting orders and paid sales, low-stock warnings, search, status filter and CSV export
- Products: add and edit, up to eight photos each (resized to WebP on upload), show or hide
- Messages from the contact form
- Settings: WhatsApp number, phone, shop email, bank account and delivery fee

## Screenshots

| Store | Product page |
| --- | --- |
| ![Store](docs/store.jpg) | ![Product page](docs/product.jpg) |

| Mega menu | Find your drone |
| --- | --- |
| ![Mega menu](docs/mega-menu.jpg) | ![Home sections](docs/home-sections.jpg) |

| Cart and delivery | Contact |
| --- | --- |
| ![Cart](docs/checkout.jpg) | ![Contact](docs/contact.jpg) |

| Staff orders | Staff products |
| --- | --- |
| ![Staff orders](docs/staff-orders.jpg) | ![Staff products](docs/staff-products.jpg) |

<img src="docs/mobile.jpg" alt="Phone view" width="300">

## Try it (Windows)

1. Install [Node.js](https://nodejs.org) 24 or later.
2. Install MySQL — the easiest way is [WampServer](https://www.wampserver.com/en/). Start it and wait until it is running.
3. Download this project (green **Code** button → **Download ZIP**) and extract it.
4. Double-click `start.bat`. The first run installs the packages, so it needs an internet connection.
5. The store opens at http://localhost:4003. The staff area is at http://localhost:4003/staff.

The database `droneclub` is created automatically with sample products. The default settings expect MySQL user `root`
with no password on port 3306; if yours differ, edit `.env` (created on first run) and start again.

On macOS or Linux: `cp .env.example .env`, then `npm install`, `npm run build`, `npm start`.

### Demo account

| Username | Password |
| --- | --- |
| admin | Demo@1234 |

For local demonstration only.

### Things to try

1. Add a drone and a spare part to the cart and place an order. Note the order code.
2. Open *Track order* and enter the code with the phone number you used.
3. Sign in as `admin`, press **Slip checked: mark paid**, then mark the order out for delivery.
4. Send a message from *Contact* and read it under *Messages*.

## Email setup (optional)

Email is off until you give the application a mail account. Without it everything else works.

1. Open the `.env` file in the project folder with Notepad. `start.bat` creates it on the first run.
2. Fill in your mail account. This is a Gmail example:

   ```ini
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=yourshop@gmail.com
   SMTP_PASSWORD=your-16-letter-app-password
   MAIL_FROM=yourshop@gmail.com
   APP_URL=http://localhost:4003
   ```

3. Gmail needs an [app password](https://myaccount.google.com/apppasswords), not your normal password. Turn on
   2-Step Verification first.
4. Restart the application (close the window and run `start.bat` again).
5. Sign in, enter your shop email under *Settings*, then place a test order with your own address.

| Event | Customer | Shop |
| --- | --- | --- |
| Order placed | Confirmation with bank details | New order alert, with low stock |
| Payment confirmed, dispatched, delivered or cancelled | Status update | |
| Contact form sent | Acknowledgement | The message |

WhatsApp is used only to contact the shop and to send the payment slip. Never commit or share your `.env` file.

## Before real use

- Set `DEMO_DATA=0` before the first run: the shop starts empty and the administrator must change the password.
- Enter your own bank, WhatsApp and phone details under *Settings*.
- Serve the site over HTTPS, set `APP_URL` to that address and back up the database.
- Use product photographs that you have the right to publish.

## Security

Passwords are hashed with scrypt, staff sessions use an HTTP-only cookie, repeated sign-ins and orders are limited,
database queries are parameterised, uploaded pictures are checked by content and re-encoded, and a content security
policy is set.

## Project layout

```
client/   React front end (pages, components, styles)
server/   Express API, database, email, sample catalogue and photos
shared/   Types and rules used by both
start.bat Installs, builds and starts the store on Windows
```

## Author

Mithun Hettige
