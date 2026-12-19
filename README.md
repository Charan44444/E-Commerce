# Grocery Mart

A full-stack online grocery store. Customers browse a catalogue, fill a cart, check out with a saved
delivery address and track their orders. Admins manage products, stock, orders and customers from a
dashboard.

| Part | Stack |
|---|---|
| Frontend (`Frontend/`) | React 19, React Router 7, Vite, hand-written CSS design system, lucide icons, Inter font |
| Backend (`Backend/`) | Node.js, Express 5, MongoDB with Mongoose 8 |
| Security | bcrypt password hashing, JWT in an httpOnly cookie, role-based access, rate-limited login, helmet headers, NoSQL-injection protection |
| Tests | `node:test` end-to-end API suite (`npm test` in `Backend/`) |

---

## Quick start

You need **Node.js 18+** and **MongoDB** (local, or a MongoDB Atlas connection string).

```bash
# 1. Backend
cd Backend
cp .env.example .env      # then set MONGO_URI and a long random JWT_SECRET
npm install
npm run seed              # optional: adds 24 sample grocery products
npm run demo              # optional: products + demo accounts + 2 months of orders
npm run create-admin -- --email you@example.com --name "Your Name" --password "YourPass123"
npm run dev               # API on http://localhost:5000

# 2. Frontend (second terminal)
cd Frontend
npm install
npm run dev               # store on http://localhost:5173
```

Open <http://localhost:5173>. Log in with the admin account you just created and you will land in
the admin panel at `/admin`; any other sign-up is a customer.

To make an existing customer an admin, run `npm run create-admin -- --email their@email.com`, or use
**Admin → Customers → Make admin**.

### Upgrading from the old version

Nothing to do by hand. When the server starts it upgrades old data automatically:
users get a role and `mobile` becomes `phone`; products get a stock count (out of stock → 0,
otherwise 100, adjust in Admin → Products), a URL slug and a category; old orders get an order
number, totals, status and history. Old plain-text passwords keep working and are hashed on the
user's next login.

---

## What's in the app

### Storefront (anyone)

| Page | URL | Features |
|---|---|---|
| Home | `/` | Hero, category tiles, popular (featured) products, new arrivals |
| Shop | `/shop` | Search, category filter, in-stock filter, sort by price/name/newest, pagination; filters live in the URL so results can be shared |
| Product | `/product/:slug` | Large image, price with MRP and discount, stock status, quantity, *Add to cart* / *Buy now*, related products |
| Cart | `/cart` | Change quantities, remove items, free-delivery progress bar; prices and stock are refreshed from the server when opened |
| Log in / Sign up | `/login`, `/register` | Email + password; after login you return to the page you were on |

The cart works without an account (it is kept in the browser); an account is needed at checkout.

### Customer account (logged in)

| Page | URL | Features |
|---|---|---|
| Checkout | `/checkout` | Pick or add a delivery address, cash on delivery, order summary |
| My orders | `/account/orders` | All orders with status |
| Order details | `/account/orders/:id` | Progress tracker (Placed → Confirmed → Shipped → Delivered), items, address, payment summary, *Cancel order* (until shipped), *Buy these again* |
| Addresses | `/account/addresses` | Add, edit, delete, set default |
| Profile & security | `/account/profile` | Edit name and phone; change password (logs out other devices) |

### Admin panel (`role: admin`)

| Page | URL | Features |
|---|---|---|
| Dashboard | `/admin` | Revenue, orders, customers, products; 7-day revenue chart; orders by status; recent orders; low-stock list |
| Orders | `/admin/orders` | Filter by status, search by order number/customer; order page with one-click next step (Confirm → Ship → Deliver, or Cancel) |
| Products | `/admin/products` | Search/filter, add & edit (image upload, category, unit, price, MRP, stock, featured, visible), hide/show, delete |
| Customers | `/admin/customers` | Search, order count and total spent, make/remove admin, delete account |

---

## How it works

```
Browser (React, :5173) ──/api, /uploads──▶ Vite dev proxy ──▶ Express API (:5000) ──▶ MongoDB
```

In development Vite forwards `/api` and `/uploads` to the backend, so the browser sees a single
origin and the session cookie just works. In production the Express server serves the built React
app itself (see *Deploying*).

### Authentication (JWT in an httpOnly cookie)

1. `POST /api/auth/login` checks the password against its bcrypt hash.
2. The server signs a JWT (`{ sub: userId, role }`, valid 7 days) and sets it as the `gm_session`
   cookie: `httpOnly` (page JavaScript can't read it, so an XSS bug can't steal it), `SameSite=Lax`
   (not sent on cross-site POSTs, which blocks CSRF) and `Secure` in production.
3. On every request `middleware/auth.js` verifies the token and **loads the user from the
   database**, so a deleted account, a role change or a password change takes effect immediately.
   Tokens issued before the last password change are rejected.
4. `requireAuth` / `requireAdmin` protect routes. The React app asks `GET /api/auth/me` on load
   to know who is logged in and shows or hides pages accordingly.

Other protections: login and register are limited to 20 attempts per IP every 15 minutes; all
input is validated and trimmed; Mongoose `sanitizeFilter` blocks `{"$ne": null}`-style injection;
`helmet` sets security headers; errors never leak internals.

### Placing an order

The browser sends only `{ items: [{ productId, quantity }], addressId }`. The server:

1. validates quantities (1–50 per product) and that the address belongs to the user;
2. loads the products. **Prices come from the database**, never from the browser;
3. **reserves stock atomically**: each product is decremented only if enough is left, so two
   customers can never buy the last item twice (anything already reserved is rolled back on failure);
4. adds a ₹40 delivery fee below ₹499, generates an order number like `GM-261219-4F7K2`;
5. saves a copy of each item's name, price and unit, so later product edits don't change history.

Cancelling (customer before shipping, or admin) returns the stock. Delivering a cash-on-delivery
order marks it paid.

### Data model

| Collection | Main fields |
|---|---|
| `users` | name, email (unique), phone, password (bcrypt), role (`customer`/`admin`), addresses[], timestamps |
| `products` | name, slug, description, category, price, mrp, unit, stock, image, isActive, featured, timestamps |
| `orders` | orderNumber, user, customer {name, email, phone}, items[], subtotal, deliveryFee, total, shippingAddress, paymentMethod, paymentStatus, status, statusHistory[], timestamps |

Product images are uploaded to `Backend/uploads/` (JPG/PNG/WebP/GIF, max 2 MB, random file names)
and only their URL is stored. Products without an image show a tinted category icon.

The demo product photos live in `Backend/seed-images/`; `npm run seed` / `npm run demo` copy them into
`uploads/` and attach them to products that have no image yet. They come from Wikimedia Commons under
public-domain / CC licences, with credits in `Backend/seed-images/CREDITS.md`. Replace them with
your own photos before using the store commercially.

---

## API reference

🔓 anyone · 👤 logged in · 🛡️ admin. Errors are always `{ "message": "..." }` with a matching status.

| Method | Path | | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | 🔓 | Create account and log in |
| POST | `/api/auth/login` | 🔓 | Log in (sets cookie) |
| POST | `/api/auth/logout` | 🔓 | Log out (clears cookie) |
| GET | `/api/auth/me` | 🔓 | `{ user }`, or `{ user: null }` when logged out |
| PATCH | `/api/account/profile` | 👤 | Update name / phone |
| POST | `/api/account/password` | 👤 | Change password |
| GET, POST | `/api/account/addresses` | 👤 | List / add address |
| PUT, DELETE | `/api/account/addresses/:id` | 👤 | Edit / delete address |
| POST | `/api/account/addresses/:id/default` | 👤 | Make default |
| GET | `/api/products` | 🔓 | List: `q`, `category`, `sort`, `inStock`, `featured`, `page`, `limit`, `ids` (admins: `all`, `lowStock`) |
| GET | `/api/products/categories` | 🔓 | Categories with counts |
| GET | `/api/products/:idOrSlug` | 🔓 | One product |
| POST, PUT, DELETE | `/api/products[/:id]` | 🛡️ | Create / update (partial) / delete |
| POST | `/api/uploads` | 🛡️ | Upload an image (`multipart/form-data`, field `image`) → `{ url }` |
| POST | `/api/orders` | 👤 | Place order |
| GET | `/api/orders/mine` | 👤 | My orders |
| GET | `/api/orders/:id` | 👤 | Order details (owner or admin) |
| POST | `/api/orders/:id/cancel` | 👤 | Cancel own order (Pending/Confirmed) |
| GET | `/api/orders` | 🛡️ | All orders: `status`, `q`, `page` |
| PATCH | `/api/orders/:id/status` | 🛡️ | Move to the next status |
| GET | `/api/admin/stats` | 🛡️ | Dashboard numbers |
| GET | `/api/admin/users` | 🛡️ | Customers: `q`, `role`, `page` |
| PATCH | `/api/admin/users/:id/role` | 🛡️ | Make admin / customer |
| DELETE | `/api/admin/users/:id` | 🛡️ | Delete account |

---

## Project structure

```
Backend/
  server.js            connects to MongoDB, runs migrations, starts the server
  app.js               Express app: security middleware, routes, error handling
  config.js            settings from .env + shop rules (delivery fee, limits)
  migrations.js        upgrades data from older versions (safe to re-run)
  middleware/          auth (JWT cookie, requireAuth/requireAdmin), errors
  models/              User, Product, Order
  routes/              auth, account, products, orders, admin, uploads
  utils/               password hashing, validation, HTTP errors
  scripts/             create-admin, seed
  tests/api.test.js    end-to-end API tests (needs MongoDB; uses a throwaway DB)
Frontend/src/
  main.jsx, App.jsx    providers and routes
  lib/                 api client, formatting & shop rules, category icons
  context/             auth, cart, toasts & confirm dialogs
  layouts/             store (header/footer), account, admin
  components/          product card, modal, address form, order parts, UI kit
  pages/               store pages, account/, admin/
  styles/              base (tokens & components), store, admin
```

---

## Scripts

| Where | Command | What it does |
|---|---|---|
| Backend | `npm run dev` | API with auto-reload |
| Backend | `npm start` | API (production) |
| Backend | `npm test` | API test suite (MongoDB must be running) |
| Backend | `npm run seed` | Add sample products (skips existing names) |
| Backend | `npm run demo` | Demo data: products, admin `admin@example.com` / `Admin@1234`, 10 customers (e.g. `ananya@example.com` / `Demo@1234`) with addresses, ~2 months of orders. Adds only; run once more and nothing is duplicated |
| Backend | `npm run create-admin -- --email … [--name … --password …]` | Create or promote an admin |
| Frontend | `npm run dev` | Dev server with API proxy |
| Frontend | `npm run build` | Production build into `Frontend/dist` |
| Frontend | `npm run lint` | ESLint |

## Deploying

1. `cd Frontend && npm run build`
2. On the server set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET` (long and random), `PORT`.
3. `cd Backend && npm start`. Express serves the API and the built site on one port, with
   `Secure` cookies. Put it behind HTTPS (e.g. a reverse proxy or a platform like Render/Railway).
4. Keep `Backend/uploads/` on persistent storage (or switch to S3/Cloudinary).

## Ideas for next steps

- Online payments (Razorpay/Stripe) alongside cash on delivery
- Email/SMS notifications and "forgot password" (needs an email provider)
- Delivery slots and serviceable PIN codes
- Coupons, wishlists, product reviews
- Store images in a CDN (S3, Cloudinary) instead of local disk
