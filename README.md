# Grocery Mart — Grocery E-Commerce Website

A full-stack grocery shop: customers browse products, fill a cart and place
cash-on-delivery orders; admins manage products, orders, customers and other admins.

- **Frontend:** React 19 + Vite + React Router (`Frontend/`)
- **Backend:** Node.js + Express 5 + MongoDB via Mongoose (`Backend/`)
- **Auth:** bcrypt-hashed passwords + JSON Web Tokens (JWT)

## Running it locally

You need Node.js 18+ and MongoDB running locally (or a MongoDB Atlas URL).

```bash
# 1. Backend
cd Backend
cp .env.example .env        # then edit: set MONGO_URI and a long random JWT_SECRET
npm install
npm run dev                 # http://localhost:5000  (npm start = without auto-reload)

# 2. Frontend (second terminal)
cd Frontend
npm install
npm run dev                 # http://localhost:5173
```

If the backend runs somewhere other than `http://localhost:5000`, create
`Frontend/.env` with `VITE_API_URL=https://your-backend-url`.

### First-time setup

1. Open <http://localhost:5173/admin/signup> and create the **first admin**.
   Anyone may create the first admin; after that only a logged-in admin can add more
   (Dashboard → *Add Admin*).
2. Log in at `/admin/login` → **Products** → add some products.
3. Open <http://localhost:5173>, click *Shop Now*, create a customer account and shop.

## How it works

### Customer journey

| Page | URL | What happens |
|---|---|---|
| Landing | `/` | Welcome page with a *Shop Now* button |
| Sign up / Log in | `/signup`, `/login` | Creates an account / logs in; the server returns a token kept in `localStorage` |
| Shop | `/home` | Products grouped by category, live search, add-to-cart with quantity |
| Product | `/product/:id` | One product in detail |
| Cart | `/cart` | Change quantities, remove items (cart lives in `localStorage`) |
| Checkout | `/checkout` | Review and place the order (cash on delivery) |
| My Orders | `/orders` | Past orders and their status |

All pages except landing, login and signup require a customer login.

### Admin panel

| Page | URL | What it does |
|---|---|---|
| Dashboard | `/admin/dashboard` | Totals: customers, products, orders, pending, revenue |
| Products | `/admin/products` | Add, edit, delete products (name, category, price, image, in stock) |
| Orders | `/admin/orders` | See every order, set status (Pending → Shipped → Delivered / Cancelled), delete |
| Users | `/admin/users` | Edit or delete customer accounts (passwords are never shown) |
| Add Admin | `/admin/signup` | Create another admin account |

### How login works

1. On login the server checks the password against its bcrypt hash and returns a
   signed JWT (valid 7 days) containing the account id and role (`user` or `admin`).
2. The frontend stores it and sends it as `Authorization: Bearer <token>` on every
   protected request (see `Frontend/src/api.js`).
3. Backend middleware (`Backend/middleware/auth.js`) verifies the token and the role.
   If it has expired, the frontend clears it and sends you back to the login page.

### How an order is placed

The cart sends only **product ids and quantities**. The server looks up each product,
refuses anything missing or out of stock, takes the **price from the database**
(so it can't be tampered with in the browser), computes the total, and stores a copy
of each item's name and price on the order, so editing or deleting a product later
does not change past orders.

## API reference

🔓 public · 👤 customer token · 🛡️ admin token

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/users/signup` | 🔓 | Create customer account |
| POST | `/api/users/login` | 🔓 | Log in → `{ token, user }` |
| GET | `/api/users/me` | 👤 | Own profile |
| GET | `/api/users` | 🛡️ | List customers |
| PUT | `/api/users/:id` | 🛡️ | Edit customer (blank password = unchanged) |
| DELETE | `/api/users/:id` | 🛡️ | Delete customer |
| GET | `/api/products` | 🔓 | List products |
| GET | `/api/products/:id` | 🔓 | One product |
| POST | `/api/products` | 🛡️ | Add product |
| PUT | `/api/products/:id` | 🛡️ | Edit product (send only the fields to change) |
| DELETE | `/api/products/:id` | 🛡️ | Delete product |
| POST | `/api/orders` | 👤 | Place order: `{ items: [{ productId, quantity }] }` |
| GET | `/api/orders/mine` | 👤 | Own orders |
| GET | `/api/orders` | 🛡️ | All orders |
| PATCH | `/api/orders/:id/status` | 🛡️ | `{ status: "Pending" \| "Shipped" \| "Delivered" \| "Cancelled" }` |
| DELETE | `/api/orders/:id` | 🛡️ | Delete order |
| POST | `/api/admins/register` | 🔓 first admin, then 🛡️ | Create admin |
| POST | `/api/admins/login` | 🔓 | Admin log in → `{ token, admin }` |
| GET | `/api/admins/stats` | 🛡️ | Dashboard numbers |

Errors always come back as `{ "message": "..." }` with a matching HTTP status.

## Project structure

```
Backend/
  server.js               Express app: middleware, routes, error handling, DB connection
  middleware/auth.js      JWT creation and requireUser / requireAdmin checks
  utils/password.js       bcrypt hashing (and upgrade of old plain-text passwords)
  utils/validate.js       input clean-up helpers
  models/                 Mongoose schemas: User, Admin, Product, Order
  routes/                 userRoutes, adminRoutes, productRoutes, orderRoutes
  controllers/            productController
Frontend/src/
  api.js                  fetch wrapper, token storage, image-file reader
  context/                cart state (CartContext.jsx) and useCart hook (cart.js)
  components/             ProtectedRoute (redirects to login when needed)
  pages/                  customer pages
  pages/admin/            admin pages
```

## Known limitations / ideas for next steps

- Images are stored inside MongoDB as base64 text; for a real shop, upload them to
  a file store (e.g. Cloudinary, S3) and keep only the URL.
- No online payment: orders are cash on delivery.
- No stock *counts*, only in-stock / out-of-stock.
- Tokens live in `localStorage`; httpOnly cookies are safer against XSS.
- No automated test suite or rate limiting on login yet.
