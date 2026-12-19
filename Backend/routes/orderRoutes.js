const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");
const { requireUser, requireAdmin } = require("../middleware/auth");
const { isValidId } = require("../utils/validate");

// 🟢 Create a new order (logged-in customers only)
// Only product ids and quantities are taken from the client; names and prices
// come from the database so a customer cannot change what they pay.
router.post("/", requireUser, async (req, res) => {
  const { items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "Order must include at least one item" });
  }

  // Merge duplicate lines and validate each one.
  const quantities = new Map();
  for (const item of items) {
    const id = item && (item.productId || item._id);
    const qty = Number(item && item.quantity);
    if (!isValidId(id) || !Number.isInteger(qty) || qty < 1 || qty > 1000) {
      return res.status(400).json({ message: "Each item needs a valid product and a quantity of at least 1" });
    }
    quantities.set(String(id), (quantities.get(String(id)) || 0) + qty);
  }

  try {
    const user = await User.findById(req.auth.id);
    if (!user) {
      return res.status(401).json({ message: "Your account no longer exists. Please sign up again." });
    }

    const products = await Product.find({ _id: mongoose.trusted({ $in: [...quantities.keys()] }) });
    if (products.length !== quantities.size) {
      return res.status(400).json({ message: "Some items in your cart are no longer available" });
    }
    const outOfStock = products.filter((p) => p.inStock === false);
    if (outOfStock.length) {
      return res.status(400).json({
        message: `Out of stock: ${outOfStock.map((p) => p.name).join(", ")}`,
      });
    }

    const orderItems = products.map((p) => ({
      product: p._id,
      name: p.name,
      price: p.price,
      quantity: quantities.get(String(p._id)),
    }));
    const total = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

    const newOrder = await Order.create({
      user: user.name,
      userId: user._id,
      userEmail: user.email,
      items: orderItems,
      total,
    });

    res.status(201).json({
      message: "Order placed successfully",
      order: newOrder,
    });
  } catch (error) {
    console.error("❌ Order Error:", error);
    res.status(500).json({ message: "Error saving order" });
  }
});

// 🟢 The logged-in customer's own orders
router.get("/mine", requireUser, async (req, res) => {
  const orders = await Order.find({ userId: req.auth.id }).sort({ createdAt: -1 });
  res.json(orders);
});

// 🟢 Get all orders (admin)
router.get("/", requireAdmin, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error("Fetch orders error:", error);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
});

// 🟢 Change an order's status (admin)
router.patch("/:id/status", requireAdmin, async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ message: "Order not found" });
  }
  const status = typeof req.body.status === "string" ? req.body.status : "";
  if (!Order.STATUSES.includes(status)) {
    return res.status(400).json({ message: `Status must be one of: ${Order.STATUSES.join(", ")}` });
  }
  const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!order) return res.status(404).json({ message: "Order not found" });
  res.json(order);
});

// 🟢 Delete an order by ID (admin)
router.delete("/:id", requireAdmin, async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ message: "Order not found" });
  }
  try {
    const deleted = await Order.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Order not found" });
    }
    res.json({ message: "Order deleted successfully" });
  } catch (error) {
    console.error("Delete order error:", error);
    res.status(500).json({ message: "Failed to delete order" });
  }
});

module.exports = router;
