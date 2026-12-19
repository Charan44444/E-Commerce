const express = require("express");
const mongoose = require("mongoose");
const config = require("../config");
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { requireAdmin } = require("../middleware/auth");
const { str, isValidId, paginate, escapeRegex } = require("../utils/validate");
const { badRequest, notFound } = require("../utils/http");

const router = express.Router();
router.use(requireAdmin);

// Numbers for the dashboard.
router.get("/stats", async (req, res) => {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 6); // today + previous 6 days

  const [customers, products, lowStock, totals, byStatus, recentOrders, daily] = await Promise.all([
    User.countDocuments({ role: "customer" }),
    Product.countDocuments(),
    Product.find({ stock: mongoose.trusted({ $lte: config.lowStockThreshold }) })
      .sort({ stock: 1 })
      .limit(6)
      .select("name stock unit image category"),
    Order.aggregate([
      { $match: { status: { $ne: "Cancelled" } } },
      { $group: { _id: null, revenue: { $sum: "$total" }, orders: { $sum: 1 } } },
    ]),
    Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Order.find().sort({ createdAt: -1 }).limit(6),
    Order.aggregate([
      { $match: { createdAt: { $gte: since }, status: { $ne: "Cancelled" } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "+05:30" } },
          revenue: { $sum: "$total" },
          orders: { $sum: 1 },
        },
      },
    ]),
  ]);

  // Fill in days with no orders so the chart always has 7 bars.
  const byDay = Object.fromEntries(daily.map((d) => [d._id, d]));
  const last7Days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
    last7Days.push({ date: key, revenue: byDay[key]?.revenue || 0, orders: byDay[key]?.orders || 0 });
  }

  res.json({
    customers,
    products,
    revenue: totals[0]?.revenue || 0,
    orders: byStatus.reduce((s, r) => s + r.count, 0),
    ordersByStatus: Object.fromEntries(Order.STATUSES.map((s) => [s, byStatus.find((r) => r._id === s)?.count || 0])),
    lowStock,
    recentOrders,
    last7Days,
  });
});

// GET /api/admin/users?q=&role=customer|admin&page=
router.get("/users", async (req, res) => {
  const filter = {};
  const role = str(req.query.role, 20);
  if (role === "customer" || role === "admin") filter.role = role;
  const q = str(req.query.q, 80);
  if (q) {
    const re = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: re }, { email: re }, { phone: re }];
  }
  const { page, limit, skip } = paginate(req.query, 20, 100);
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  // Order count and total spent for each user on this page.
  const stats = await Order.aggregate([
    { $match: { user: { $in: users.map((u) => u._id) }, status: { $ne: "Cancelled" } } },
    { $group: { _id: "$user", orders: { $sum: 1 }, spent: { $sum: "$total" } } },
  ]);
  const statsById = Object.fromEntries(stats.map((s) => [String(s._id), s]));
  const items = users.map((u) => ({
    ...u.toJSON(),
    addresses: undefined,
    orderCount: statsById[String(u._id)]?.orders || 0,
    totalSpent: statsById[String(u._id)]?.spent || 0,
  }));

  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

const loadOtherUser = async (req) => {
  if (!isValidId(req.params.id)) throw notFound("User not found");
  if (String(req.params.id) === String(req.user._id)) {
    throw badRequest("You can't change your own account from here");
  }
  const user = await User.findById(req.params.id);
  if (!user) throw notFound("User not found");
  return user;
};

// Make someone an admin, or turn an admin back into a customer.
router.patch("/users/:id/role", async (req, res) => {
  const user = await loadOtherUser(req);
  const role = str(req.body.role, 20);
  if (role !== "customer" && role !== "admin") throw badRequest("Role must be customer or admin");
  user.role = role;
  await user.save();
  res.json({ user });
});

router.delete("/users/:id", async (req, res) => {
  const user = await loadOtherUser(req);
  await user.deleteOne();
  // Orders are kept for the shop's records; they still hold the customer's name.
  res.json({ message: "User deleted" });
});

module.exports = router;
