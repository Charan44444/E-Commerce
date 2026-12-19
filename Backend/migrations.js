// Upgrades data saved by older versions of the app. Runs at startup and is
// safe to run any number of times: each step only touches records that still
// have the old shape.
const crypto = require("crypto");
const mongoose = require("mongoose");
const Product = require("./models/Product");
const Order = require("./models/Order");
const { hashPassword } = require("./utils/password");

async function runMigrations() {
  const db = mongoose.connection.db;
  const users = db.collection("users");
  const products = db.collection("products");
  const orders = db.collection("orders");
  const log = (msg, n) => n && console.log(`  ↳ migrated ${n} ${msg}`);

  // Users: add role, rename mobile -> phone, drop unused profile picture field.
  log("users (role)", (await users.updateMany({ role: { $exists: false } }, { $set: { role: "customer" } })).modifiedCount);
  log("users (phone)", (await users.updateMany({ mobile: { $exists: true } }, { $rename: { mobile: "phone" } })).modifiedCount);
  await users.updateMany({ profile: { $exists: true } }, { $unset: { profile: "" } });
  await users.updateMany({ addresses: { $exists: false } }, { $set: { addresses: [] } });

  // Very old accounts stored passwords as plain text. Hash them, so the same
  // password keeps working but is never readable in the database.
  const plain = await users.find({ password: { $type: "string", $not: /^\$2[aby]\$\d{2}\$/ } }, { projection: { password: 1 } }).toArray();
  for (const u of plain) {
    await users.updateOne({ _id: u._id, password: u.password }, { $set: { password: await hashPassword(u.password) } });
  }
  log("users (password hashed)", plain.length);

  // Admins used to live in their own collection; they are now users with role "admin".
  const collections = (await db.listCollections({ name: "admins" }).toArray()).length;
  if (collections && (await db.collection("admins").countDocuments()) === 0) {
    await db.collection("admins").drop();
  }

  // Products: in-stock flag -> stock count; add slug, active flag, category.
  log(
    "products (stock)",
    (await products.updateMany({ stock: { $exists: false }, inStock: false }, { $set: { stock: 0 } })).modifiedCount +
      (await products.updateMany({ stock: { $exists: false } }, { $set: { stock: 100 } })).modifiedCount
  );
  await products.updateMany({ inStock: { $exists: true } }, { $unset: { inStock: "" } });
  await products.updateMany({ isActive: { $exists: false } }, { $set: { isActive: true } });
  await products.updateMany({ featured: { $exists: false } }, { $set: { featured: false } });
  await products.updateMany(
    { $or: [{ category: { $exists: false } }, { category: "" }, { category: "Other Products" }] },
    { $set: { category: "Other" } }
  );
  for (const p of await products.find({ slug: { $exists: false } }).toArray()) {
    const slug = `${Product.slugify(p.name || "product")}-${crypto.randomBytes(2).toString("hex")}`;
    await products.updateOne({ _id: p._id }, { $set: { slug } });
  }

  // Orders: give old orders a number, totals, status and history.
  let migratedOrders = 0;
  for (const o of await orders.find({ orderNumber: { $exists: false } }).toArray()) {
    const items = (o.items || []).map((i) => ({
      product: i.product || i._id,
      name: i.name,
      image: "",
      unit: "",
      price: Number(i.price) || 0,
      quantity: Number(i.quantity) || 1,
    }));
    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const created = o.createdAt || o._id.getTimestamp();
    const status = Order.STATUSES.includes(o.status) ? o.status : "Pending";
    await orders.updateOne(
      { _id: o._id },
      {
        $set: {
          orderNumber: Order.generateOrderNumber(created),
          items,
          customer: { name: o.user && typeof o.user === "string" ? o.user : "Guest", email: o.userEmail || "", phone: "" },
          user: o.userId || null,
          subtotal,
          deliveryFee: 0,
          total: typeof o.total === "number" ? o.total : subtotal,
          paymentMethod: "COD",
          paymentStatus: status === "Delivered" ? "Paid" : "Pending",
          status,
          statusHistory: [{ status, at: created, by: "system" }],
          createdAt: created,
          updatedAt: o.updatedAt || created,
        },
        $unset: { userId: "", userEmail: "" },
      }
    );
    migratedOrders++;
  }
  log("orders", migratedOrders);
}

module.exports = runMigrations;
