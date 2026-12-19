// Fills the database with realistic demo data so every screen has something to
// show: the product catalogue, an admin, ten customers with addresses, and
// about two months of orders in every status.
//
//   npm run demo
//
// Safe to run more than once: existing products and accounts are kept, and
// orders are only generated the first time. Nothing that is already in the
// database is changed or deleted.
const mongoose = require("mongoose");
const config = require("../config");
const runMigrations = require("../migrations");
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { hashPassword } = require("../utils/password");
const { seedProducts, attachImages } = require("./seed");

const ADMIN_PASSWORD = "Admin@1234";
const CUSTOMER_PASSWORD = "Demo@1234";

const ADMINS = [{ name: "Store Admin", email: "admin@example.com", phone: "9000000001" }];

// [name, email, phone, [label, line1, line2, city, state, pincode], ...]
const CUSTOMERS = [
  ["Ananya Sharma", "ananya@example.com", "9876501234",
    ["Home", "Flat 302, Lakeview Apartments", "Road No. 12, Banjara Hills", "Hyderabad", "Telangana", "500034"],
    ["Office", "4th Floor, Cyber Towers", "HITEC City", "Hyderabad", "Telangana", "500081"]],
  ["Rahul Verma", "rahul.verma@example.com", "9812345670",
    ["Home", "B-14, Green Park Extension", "Near Uphaar Cinema", "New Delhi", "Delhi", "110016"]],
  ["Priya Nair", "priya.nair@example.com", "9847012345",
    ["Home", "Kollanoor House, MG Road", "Ravipuram", "Kochi", "Kerala", "682016"]],
  ["Arjun Reddy", "arjun.reddy@example.com", "9949123456",
    ["Home", "Plot 45, Jubilee Enclave", "Madhapur", "Hyderabad", "Telangana", "500033"]],
  ["Sneha Patil", "sneha.patil@example.com", "9822334455",
    ["Home", "12, Shanti Kunj Society", "Kothrud", "Pune", "Maharashtra", "411038"],
    ["Parents", "Patil Wada, Station Road", "", "Kolhapur", "Maharashtra", "416001"]],
  ["Karthik Iyer", "karthik.iyer@example.com", "9840011223",
    ["Home", "Door 7, 2nd Cross Street", "Adyar", "Chennai", "Tamil Nadu", "600020"]],
  ["Meera Joshi", "meera.joshi@example.com", "9829098765",
    ["Home", "C-201, Shyam Residency", "Vaishali Nagar", "Jaipur", "Rajasthan", "302021"]],
  ["Vikram Singh", "vikram.singh@example.com", "9876123450",
    ["Home", "House 88, Sector 21", "", "Chandigarh", "Chandigarh", "160022"]],
  ["Divya Menon", "divya.menon@example.com", "9741234567",
    ["Home", "#23, 5th Main, 8th Cross", "Indiranagar", "Bengaluru", "Karnataka", "560038"]],
  ["Rohan Gupta", "rohan.gupta@example.com", "9831122334",
    ["Home", "17/2, Lake Town Block A", "", "Kolkata", "West Bengal", "700089"]],
];

// Seeded random numbers, so every run produces the same demo data.
let seed = 20261219;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (min, max) => min + Math.floor(rand() * (max - min + 1));

const HOUR = 3600e3;
const DAY = 24 * HOUR;

// A time `daysAgo` days back, during shop hours (8am–10pm India time).
function orderTime(daysAgo, now) {
  const ist = new Date(now.getTime() + 5.5 * HOUR);
  ist.setUTCHours(0, 0, 0, 0);
  const start = ist.getTime() - 5.5 * HOUR - daysAgo * DAY; // midnight IST
  let t = start + (8 + rand() * 14) * HOUR;
  if (t > now.getTime() - 10 * 60e3) t = now.getTime() - between(15, 180) * 60e3;
  return new Date(t);
}

function addressSnapshot(a) {
  const { fullName, phone, line1, line2, city, state, pincode } = a;
  return { fullName, phone, line1, line2, city, state, pincode };
}

function buildBasket(products) {
  const count = between(2, 6);
  const chosen = new Map();
  while (chosen.size < count) {
    const p = rand() < 0.4 ? pick(products.filter((x) => x.featured)) || pick(products) : pick(products);
    if (!chosen.has(String(p._id))) chosen.set(String(p._id), p);
  }
  return [...chosen.values()].map((p) => ({
    product: p._id,
    name: p.name,
    image: p.image || "",
    unit: p.unit || "",
    category: p.category,
    price: p.price,
    quantity: p.price > 200 ? 1 : between(1, 3),
  }));
}

// Status history for an order placed at `placed` that ends in `status`.
function historyFor(status, placed, now) {
  const at = (h) => new Date(Math.min(placed.getTime() + h * HOUR, now.getTime() - 60e3));
  const h = [{ status: "Pending", at: placed, by: "customer" }];
  if (status === "Cancelled") {
    h.push({ status: "Cancelled", at: at(between(1, 5)), by: rand() < 0.6 ? "customer" : "admin" });
    return h;
  }
  if (status === "Pending") return h;
  const confirmed = between(1, 3);
  h.push({ status: "Confirmed", at: at(confirmed), by: "admin" });
  if (status === "Confirmed") return h;
  const shipped = confirmed + between(4, 14);
  h.push({ status: "Shipped", at: at(shipped), by: "admin" });
  if (status === "Shipped") return h;
  h.push({ status: "Delivered", at: at(shipped + between(3, 20)), by: "admin" });
  return h;
}

// Older orders are mostly delivered; recent ones are still moving.
function statusFor(daysAgo) {
  const r = rand();
  if (daysAgo === 0) return r < 0.55 ? "Pending" : r < 0.85 ? "Confirmed" : "Cancelled";
  if (daysAgo === 1) return r < 0.2 ? "Confirmed" : r < 0.6 ? "Shipped" : r < 0.92 ? "Delivered" : "Cancelled";
  if (daysAgo === 2) return r < 0.15 ? "Shipped" : r < 0.9 ? "Delivered" : "Cancelled";
  return r < 0.9 ? "Delivered" : "Cancelled";
}

function makeOrder(user, address, status, placed, products, now) {
  const items = buildBasket(products);
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const deliveryFee = subtotal >= config.freeDeliveryMin ? 0 : config.deliveryFee;
  const statusHistory = historyFor(status, placed, now);
  const order = new Order({
    orderNumber: Order.generateOrderNumber(placed),
    user: user._id,
    customer: { name: user.name, email: user.email, phone: user.phone },
    items,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    shippingAddress: addressSnapshot(address),
    paymentMethod: "COD",
    paymentStatus: status === "Delivered" ? "Paid" : "Pending",
    status,
    statusHistory,
  });
  const doc = order.toObject();
  doc.createdAt = placed;
  doc.updatedAt = statusHistory[statusHistory.length - 1].at;
  return doc;
}

async function ensureUser({ name, email, phone, role, password, addresses = [], joinedDaysAgo }) {
  const existing = await User.findOne({ email });
  if (existing) return { user: existing, created: false };
  const user = await User.create({ name, email, phone, role, password: await hashPassword(password), addresses });
  const joined = new Date(Date.now() - joinedDaysAgo * DAY);
  await User.collection.updateOne({ _id: user._id }, { $set: { createdAt: joined, updatedAt: joined } });
  return { user, created: true };
}

(async () => {
  await mongoose.connect(config.mongoUri);
  console.log(`Database: ${mongoose.connection.db.databaseName}`);
  await runMigrations();
  await mongoose.syncIndexes();

  const addedProducts = await seedProducts();
  console.log(`Products: ${addedProducts} added, photos attached to ${await attachImages()}`);

  let createdUsers = 0;
  for (const a of ADMINS) {
    const { created } = await ensureUser({ ...a, role: "admin", password: ADMIN_PASSWORD, joinedDaysAgo: 120 });
    createdUsers += created;
  }
  const customers = [];
  for (const [i, [name, email, phone, ...addrs]] of CUSTOMERS.entries()) {
    const addresses = addrs.map(([label, line1, line2, city, state, pincode], j) => ({
      label, fullName: name, phone, line1, line2, city, state, pincode, isDefault: j === 0,
    }));
    const { user, created } = await ensureUser({
      name, email, phone, role: "customer", password: CUSTOMER_PASSWORD, addresses, joinedDaysAgo: 90 - i * 7,
    });
    createdUsers += created;
    customers.push(user);
  }
  console.log(`Accounts: ${createdUsers} added`);

  const demoIds = customers.map((c) => c._id);
  if (await Order.exists({ user: mongoose.trusted({ $in: demoIds }) })) {
    console.log("Orders: demo orders already exist, skipped");
  } else {
    const products = await Product.find({ isActive: true, category: mongoose.trusted({ $ne: "Other" }) }).lean();
    const now = new Date();
    const orders = [];

    // Ananya (the account to try first) gets one order in every status.
    const ananya = customers[0];
    const story = [[0, "Pending"], [1, "Shipped"], [3, "Cancelled"], [2, "Confirmed"], [6, "Delivered"], [13, "Delivered"], [27, "Delivered"]];
    for (const [daysAgo, status] of story) {
      const placed = status === "Confirmed" ? orderTime(0, now) : orderTime(daysAgo, now);
      orders.push(makeOrder(ananya, ananya.addresses[0], status, placed, products, now));
    }

    // Everyone else: 1–4 orders a day over the last 60 days, busier recently.
    for (let daysAgo = 0; daysAgo < 60; daysAgo++) {
      const n = daysAgo < 14 ? between(2, 4) : between(0, 2);
      for (let k = 0; k < n; k++) {
        const c = pick(customers.slice(1));
        const address = rand() < 0.8 ? c.addresses[0] : pick(c.addresses);
        orders.push(makeOrder(c, address, statusFor(daysAgo), orderTime(daysAgo, now), products, now));
      }
    }
    await Order.collection.insertMany(orders);
    console.log(`Orders: ${orders.length} added`);
  }

  // Orders keep a copy of each item's image; fill in photos for items saved without one.
  const withPhoto = await Product.find({ image: mongoose.trusted({ $nin: ["", null] }) }, "image").lean();
  let fixedItems = 0;
  for (const p of withPhoto) {
    const r = await Order.collection.updateMany(
      { items: { $elemMatch: { product: p._id, image: { $in: ["", null] } } } },
      { $set: { "items.$[it].image": p.image } },
      { arrayFilters: [{ "it.product": p._id, "it.image": { $in: ["", null] } }] }
    );
    fixedItems += r.modifiedCount;
  }
  if (fixedItems) console.log(`Orders: photos filled in for ${fixedItems} order item(s)`);

  console.log(`
Demo logins (open http://localhost:5173/login)
  Admin     admin@example.com     ${ADMIN_PASSWORD}
  Customer  ananya@example.com    ${CUSTOMER_PASSWORD}   (has an order in every status)
  Other customers: any *@example.com from scripts/demo.js, password ${CUSTOMER_PASSWORD}`);
  await mongoose.disconnect();
})().catch(async (err) => {
  console.error("❌", err.message);
  await mongoose.disconnect();
  process.exit(1);
});
