// End-to-end API tests. Needs a running MongoDB; uses (and then deletes) a
// separate database so real data is never touched.
//
//   npm test
//   MONGO_URI_TEST=mongodb://host:27017/some_test_db npm test
process.env.MONGO_URI = process.env.MONGO_URI_TEST || "mongodb://127.0.0.1:27017/grocery_mart_test";
process.env.JWT_SECRET = "test-secret-".padEnd(48, "x");
process.env.AUTH_RATE_LIMIT = "1000";

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const app = require("../app");
const runMigrations = require("../migrations");
const User = require("../models/User");
const { hashPassword } = require("../utils/password");

let server;
let base;

// A tiny HTTP client that remembers its session cookie, like a browser tab.
const client = () => {
  let cookie = "";
  return async (method, path, body) => {
    const headers = {};
    if (cookie) headers.Cookie = cookie;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const res = await fetch(base + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) cookie = setCookie.split(";")[0].endsWith("=") ? "" : setCookie.split(";")[0];
    let data = null;
    try {
      data = await res.json();
    } catch {
      /* no body */
    }
    return { status: res.status, data, setCookie };
  };
};

const ADDRESS = {
  label: "Home",
  fullName: "Asha Rao",
  phone: "9876543210",
  line1: "12 MG Road",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560001",
};

before(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  await mongoose.syncIndexes();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
});

// Shared state across the ordered tests below.
const admin = client();
const shopper = client();
const other = client();
let apple;
let milk;
let addressId;
let orderId;

test("setup: admin account (created like the create-admin script does)", async () => {
  await User.create({ name: "Admin", email: "admin@shop.test", password: await hashPassword("Admin1234"), role: "admin" });
  const r = await admin("POST", "/api/auth/login", { email: "ADMIN@shop.test", password: "Admin1234" });
  assert.equal(r.status, 200);
  assert.equal(r.data.user.role, "admin");
  assert.equal(r.data.user.password, undefined);
  assert.match(r.setCookie, /HttpOnly/i);
  assert.match(r.setCookie, /SameSite=Lax/i);
});

test("register validates input and logs the user in", async () => {
  let r = await shopper("POST", "/api/auth/register", { name: "Asha", email: "asha@x.com", password: "short", phone: "9876543210" });
  assert.equal(r.status, 400);
  r = await shopper("POST", "/api/auth/register", { name: "Asha", email: "asha@x.com", password: "password1", phone: "123" });
  assert.equal(r.status, 400);
  assert.match(r.data.message, /mobile/);
  r = await shopper("POST", "/api/auth/register", { name: "Asha", email: "Asha@X.com", password: "password1", phone: "+91 98765 43210" });
  assert.equal(r.status, 201);
  assert.equal(r.data.user.role, "customer");
  assert.equal(r.data.user.phone, "9876543210");
  r = await shopper("GET", "/api/auth/me");
  assert.equal(r.status, 200);
  assert.equal(r.data.user.email, "asha@x.com");

  r = await other("POST", "/api/auth/register", { name: "Dup", email: "asha@x.com", password: "password1", phone: "9876543211" });
  assert.equal(r.status, 409);
});

test("login rejects wrong passwords and NoSQL injection", async () => {
  const anon = client();
  let r = await anon("POST", "/api/auth/login", { email: "asha@x.com", password: "wrong-pass1" });
  assert.equal(r.status, 401);
  r = await anon("POST", "/api/auth/login", { email: { $ne: null }, password: { $ne: null } });
  assert.equal(r.status, 400);
  r = await anon("GET", "/api/auth/me");
  assert.equal(r.data.user, null, "not logged in");
});

test("forged session cookie is rejected", async () => {
  const res = await fetch(base + "/api/auth/me", { headers: { Cookie: "gm_session=not.a.real.token" } });
  assert.equal((await res.json()).user, null);
  const r = await fetch(base + "/api/orders/mine", { headers: { Cookie: "gm_session=not.a.real.token" } });
  assert.equal(r.status, 401);
});

test("only admins can manage products", async () => {
  let r = await shopper("POST", "/api/products", { name: "Hack", price: 1 });
  assert.equal(r.status, 403);
  r = await admin("POST", "/api/products", { name: "Apple", price: 200, mrp: 250, stock: 3, unit: "1 kg", category: "Fruits", featured: true });
  assert.equal(r.status, 201);
  apple = r.data.product;
  assert.equal(apple.inStock, true);
  assert.equal(apple.discountPercent, 20);
  assert.match(apple.slug, /^apple-/);
  r = await admin("POST", "/api/products", { name: "Milk", price: 60, stock: 10, category: "Dairy & Eggs" });
  milk = r.data.product;
  r = await admin("POST", "/api/products", { name: "Bad", price: 100, mrp: 50 });
  assert.equal(r.status, 400, "MRP below price is refused");
  r = await admin("POST", "/api/products", { name: "Bad", price: 10, image: "javascript:alert(1)" });
  assert.equal(r.status, 400, "unsafe image URL is refused");
  r = await admin("PUT", `/api/products/${milk._id}`, { price: 58 });
  assert.equal(r.data.product.price, 58);
  assert.equal(r.data.product.category, "Dairy & Eggs", "partial update keeps other fields");
});

test("catalogue: search, category, sort, slug lookup, hidden products", async () => {
  let r = await shopper("GET", "/api/products?q=app");
  assert.deepEqual(r.data.items.map((p) => p.name), ["Apple"]);
  r = await shopper("GET", "/api/products?category=Dairy%20%26%20Eggs");
  assert.equal(r.data.total, 1);
  r = await shopper("GET", "/api/products?sort=price_asc");
  assert.deepEqual(r.data.items.map((p) => p.name), ["Milk", "Apple"]);
  r = await shopper("GET", `/api/products/${apple.slug}`);
  assert.equal(r.data.product.name, "Apple");
  r = await shopper("GET", "/api/products/categories");
  assert.equal(r.data.categories.length, 2);

  await admin("PUT", `/api/products/${milk._id}`, { isActive: false });
  r = await shopper("GET", "/api/products");
  assert.equal(r.data.total, 1, "hidden product not listed");
  r = await shopper("GET", `/api/products/${milk._id}`);
  assert.equal(r.status, 404);
  r = await admin("GET", "/api/products?all=1");
  assert.equal(r.data.total, 2, "admin sees hidden products");
  await admin("PUT", `/api/products/${milk._id}`, { isActive: true });
});

test("addresses: validation, default handling", async () => {
  let r = await shopper("POST", "/api/account/addresses", { ...ADDRESS, pincode: "12" });
  assert.equal(r.status, 400);
  r = await shopper("POST", "/api/account/addresses", ADDRESS);
  assert.equal(r.status, 201);
  addressId = r.data.address._id;
  assert.equal(r.data.address.isDefault, true, "first address becomes default");
  r = await shopper("POST", "/api/account/addresses", { ...ADDRESS, label: "Work", isDefault: true });
  assert.equal(r.data.addresses.filter((a) => a.isDefault).length, 1);
  const work = r.data.addresses.find((a) => a.label === "Work");
  r = await shopper("DELETE", `/api/account/addresses/${work._id}`);
  assert.equal(r.data.addresses[0].isDefault, true, "default moves when default is deleted");
});

test("orders: server prices, delivery fee, stock reservation", async () => {
  let r = await client()("POST", "/api/orders", { items: [{ productId: apple._id, quantity: 1 }], addressId });
  assert.equal(r.status, 401, "must be logged in");
  r = await shopper("POST", "/api/orders", { items: [{ productId: apple._id, quantity: 1 }] });
  assert.equal(r.status, 400, "address required");

  r = await shopper("POST", "/api/orders", {
    items: [{ productId: apple._id, quantity: 2, price: 1 }],
    addressId,
  });
  assert.equal(r.status, 201);
  const order = r.data.order;
  orderId = order._id;
  assert.equal(order.subtotal, 400, "price comes from the database");
  assert.equal(order.deliveryFee, 40, "below free-delivery minimum");
  assert.equal(order.total, 440);
  assert.match(order.orderNumber, /^GM-\d{6}-[0-9A-F]{5}$/);
  assert.equal(order.shippingAddress.city, "Bengaluru");
  assert.equal(order.status, "Pending");

  r = await shopper("GET", `/api/products/${apple._id}`);
  assert.equal(r.data.product.stock, 1, "stock reduced");

  r = await shopper("POST", "/api/orders", { items: [{ productId: apple._id, quantity: 2 }], addressId });
  assert.equal(r.status, 409);
  assert.match(r.data.message, /Only 1/);

  r = await shopper("POST", "/api/orders", { items: [{ productId: milk._id, quantity: 9 }], addressId });
  assert.equal(r.data.order.deliveryFee, 0, "free delivery above the minimum");
});

test("orders: privacy between customers", async () => {
  await other("POST", "/api/auth/register", { name: "Ravi", email: "ravi@x.com", password: "password1", phone: "9876500000" });
  let r = await other("GET", `/api/orders/${orderId}`);
  assert.equal(r.status, 404, "can't see someone else's order");
  r = await other("GET", "/api/orders/mine");
  assert.equal(r.data.total, 0);
  r = await other("GET", "/api/orders");
  assert.equal(r.status, 403);
  r = await shopper("GET", "/api/orders/mine");
  assert.equal(r.data.total, 2);
});

test("orders: status workflow and cancellation restore stock", async () => {
  let r = await admin("PATCH", `/api/orders/${orderId}/status`, { status: "Delivered" });
  assert.equal(r.status, 400, "can't skip steps");
  r = await admin("PATCH", `/api/orders/${orderId}/status`, { status: "Confirmed" });
  assert.equal(r.status, 200);
  assert.deepEqual(r.data.nextStatuses, ["Shipped", "Cancelled"]);

  r = await shopper("POST", `/api/orders/${orderId}/cancel`);
  assert.equal(r.status, 200);
  assert.equal(r.data.order.status, "Cancelled");
  assert.deepEqual(r.data.order.statusHistory.map((h) => h.status), ["Pending", "Confirmed", "Cancelled"]);
  r = await shopper("GET", `/api/products/${apple._id}`);
  assert.equal(r.data.product.stock, 3, "stock returned");

  r = await shopper("POST", `/api/orders/${orderId}/cancel`);
  assert.equal(r.status, 400, "already cancelled");

  r = await shopper("GET", "/api/orders/mine");
  const milkOrder = r.data.items.find((o) => o.status === "Pending");
  for (const s of ["Confirmed", "Shipped", "Delivered"]) {
    r = await admin("PATCH", `/api/orders/${milkOrder._id}/status`, { status: s });
    assert.equal(r.status, 200);
  }
  assert.equal(r.data.order.paymentStatus, "Paid", "COD marked paid on delivery");
  r = await shopper("POST", `/api/orders/${milkOrder._id}/cancel`);
  assert.equal(r.status, 400, "delivered orders can't be cancelled");
});

test("admin: stats and user management", async () => {
  let r = await shopper("GET", "/api/admin/stats");
  assert.equal(r.status, 403);
  r = await admin("GET", "/api/admin/stats");
  assert.equal(r.status, 200);
  assert.equal(r.data.customers, 2);
  assert.equal(r.data.revenue, 522, "cancelled orders excluded");
  assert.equal(r.data.ordersByStatus.Cancelled, 1);
  assert.equal(r.data.last7Days.length, 7);
  assert.equal(r.data.lowStock.length, 2);

  r = await admin("GET", "/api/admin/users?q=asha");
  assert.equal(r.data.items.length, 1);
  assert.equal(r.data.items[0].orderCount, 1);
  assert.equal(r.data.items[0].totalSpent, 522);
  const ravi = (await admin("GET", "/api/admin/users?q=ravi")).data.items[0];

  const me = (await admin("GET", "/api/auth/me")).data.user;
  r = await admin("PATCH", `/api/admin/users/${me._id}/role`, { role: "customer" });
  assert.equal(r.status, 400, "can't demote yourself");

  r = await admin("PATCH", `/api/admin/users/${ravi._id}/role`, { role: "admin" });
  assert.equal(r.data.user.role, "admin");
  r = await other("GET", "/api/admin/stats");
  assert.equal(r.status, 200, "promotion takes effect immediately");
  await admin("PATCH", `/api/admin/users/${ravi._id}/role`, { role: "customer" });
  r = await other("GET", "/api/admin/stats");
  assert.equal(r.status, 403, "demotion takes effect immediately");

  r = await admin("DELETE", `/api/admin/users/${ravi._id}`);
  assert.equal(r.status, 200);
  r = await other("GET", "/api/auth/me");
  assert.equal(r.data.user, null, "deleted user's session ends");
});

test("account: profile update and password change", async () => {
  let r = await shopper("PATCH", "/api/account/profile", { name: "Asha R", phone: "9000000001" });
  assert.equal(r.status, 200);
  assert.equal(r.data.user.name, "Asha R");

  r = await shopper("POST", "/api/account/password", { currentPassword: "nope", newPassword: "newpass123" });
  assert.equal(r.status, 400);
  r = await shopper("POST", "/api/account/password", { currentPassword: "password1", newPassword: "newpass123" });
  assert.equal(r.status, 200);
  r = await shopper("GET", "/api/auth/me");
  assert.equal(r.data.user.email, "asha@x.com", "this device stays logged in");

  r = await client()("POST", "/api/auth/login", { email: "asha@x.com", password: "newpass123" });
  assert.equal(r.status, 200);

  r = await shopper("POST", "/api/auth/logout");
  assert.equal(r.status, 200);
  r = await shopper("GET", "/api/auth/me");
  assert.equal(r.data.user, null);
});

test("errors are JSON with a message", async () => {
  const res = await fetch(base + "/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{bad" });
  assert.equal(res.status, 400);
  assert.match((await res.json()).message, /JSON/);
  const r = await client()("GET", "/api/nope");
  assert.equal(r.status, 404);
  assert.equal(r.data.message, "Not found");
});

test("migrations upgrade data from the old app", async () => {
  const db = mongoose.connection.db;
  await db.collection("users").insertOne({ name: "Old", email: "old@x.com", password: "plain1", mobile: "9999999999", profile: "" });
  await db.collection("products").insertOne({ name: "Old Tomato", description: "Fresh", image: "", inStock: true, price: 10 });
  await db.collection("orders").insertOne({ items: [{ name: "Old Tomato", price: 10, quantity: 3 }], createdAt: new Date() });

  await runMigrations();
  await runMigrations(); // idempotent

  const u = await db.collection("users").findOne({ email: "old@x.com" });
  assert.equal(u.role, "customer");
  assert.equal(u.phone, "9999999999");
  const p = await db.collection("products").findOne({ name: "Old Tomato" });
  assert.equal(p.stock, 100);
  assert.equal(p.isActive, true);
  assert.equal(p.category, "Other");
  assert.match(p.slug, /^old-tomato-/);
  const o = await db.collection("orders").findOne({ "items.name": "Old Tomato" });
  assert.equal(o.total, 30);
  assert.equal(o.status, "Pending");
  assert.match(o.orderNumber, /^GM-/);

  const r = await client()("POST", "/api/auth/login", { email: "old@x.com", password: "plain1" });
  assert.equal(r.status, 200, "plain-text password still works once, then is hashed");
  const after = await db.collection("users").findOne({ email: "old@x.com" });
  assert.match(after.password, /^\$2[aby]\$/);
});
