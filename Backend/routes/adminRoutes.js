const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Admin = require("../models/Admin");
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { signToken, optionalAuth, requireAdmin } = require("../middleware/auth");
const { hashPassword, checkPassword } = require("../utils/password");
const { str } = require("../utils/validate");

// Anyone may create the very first admin account (to set the shop up).
// After that, only a logged-in admin can create more.
router.post("/register", optionalAuth, async (req, res) => {
  const adminCount = await Admin.countDocuments();
  if (adminCount > 0 && req.auth?.role !== "admin") {
    return res.status(403).json({ message: "Only a logged-in admin can create new admin accounts" });
  }

  const name = str(req.body.name);
  const email = str(req.body.email).toLowerCase();
  const password = str(req.body.password);
  const profile = str(req.body.profile);

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email and password are required" });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }
  if (await Admin.exists({ email })) {
    return res.status(409).json({ message: "An admin with this email already exists" });
  }

  try {
    await Admin.create({ name, email, password: await hashPassword(password), profile });
    res.status(201).json({ message: "Admin created successfully" });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "An admin with this email already exists" });
    }
    console.error("Admin register error:", err);
    res.status(500).json({ message: "Error creating admin" });
  }
});

router.post("/login", async (req, res) => {
  const email = str(req.body.email).toLowerCase();
  const password = str(req.body.password);
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  try {
    const admin = await Admin.findOne({ email });
    const { ok, needsRehash } = await checkPassword(password, admin?.password);
    if (!ok) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (needsRehash) {
      admin.password = await hashPassword(password);
      await admin.save();
    }
    res.json({ message: "Login successful", token: signToken(admin._id, "admin"), admin });
  } catch (err) {
    console.error("Admin login error:", err);
    res.status(500).json({ message: "Login failed" });
  }
});

// Summary numbers for the admin dashboard
router.get("/stats", requireAdmin, async (req, res) => {
  const [users, products, orders, pendingOrders, revenue] = await Promise.all([
    User.countDocuments(),
    Product.countDocuments(),
    Order.countDocuments(),
    // Orders saved before statuses existed have no status field: they count as Pending.
    Order.countDocuments({ status: mongoose.trusted({ $in: ["Pending", null] }) }),
    Order.aggregate([
      { $match: { status: { $ne: "Cancelled" } } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]),
  ]);
  res.json({ users, products, orders, pendingOrders, revenue: revenue[0]?.total || 0 });
});

module.exports = router;
