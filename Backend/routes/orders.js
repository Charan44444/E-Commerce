const express = require("express");
const mongoose = require("mongoose");
const config = require("../config");
const Order = require("../models/Order");
const Product = require("../models/Product");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { str, isValidId, paginate, escapeRegex } = require("../utils/validate");
const { HttpError, badRequest, notFound, forbidden, conflict } = require("../utils/http");

const router = express.Router();

const deliveryFeeFor = (subtotal) => (subtotal >= config.freeDeliveryMin ? 0 : config.deliveryFee);

// Gives stock back (used when an order fails or is cancelled).
const restoreStock = (items) =>
  Promise.all(
    items
      .filter((i) => i.product)
      .map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } }))
  );

const addHistory = (order, status, by) => {
  order.status = status;
  order.statusHistory.push({ status, at: new Date(), by });
  if (status === "Delivered" && order.paymentMethod === "COD") order.paymentStatus = "Paid";
};

/**
 * POST /api/orders   { items: [{ productId, quantity }], addressId }
 * Only ids and quantities come from the browser. Names, prices and stock come
 * from the database, so a customer cannot change what they pay.
 */
router.post("/", requireAuth, async (req, res) => {
  const { items } = req.body;
  if (!Array.isArray(items) || items.length === 0) throw badRequest("Your cart is empty");
  if (items.length > 100) throw badRequest("Too many items in one order");

  // Merge duplicate lines and validate quantities.
  const wanted = new Map();
  for (const item of items) {
    const id = item?.productId;
    const qty = Number(item?.quantity);
    if (!isValidId(id) || !Number.isInteger(qty) || qty < 1) {
      throw badRequest("Each item needs a valid product and a quantity of at least 1");
    }
    wanted.set(id, (wanted.get(id) || 0) + qty);
  }
  for (const qty of wanted.values()) {
    if (qty > config.maxQtyPerItem) throw badRequest(`You can order at most ${config.maxQtyPerItem} of each item`);
  }

  const address = isValidId(req.body.addressId) ? req.user.addresses.id(req.body.addressId) : null;
  if (!address) throw badRequest("Please choose a delivery address");

  const products = await Product.find({ _id: mongoose.trusted({ $in: [...wanted.keys()] }), isActive: true });
  if (products.length !== wanted.size) {
    throw conflict("Some items in your cart are no longer available. Please review your cart.");
  }

  // Reserve stock one product at a time. Each update only succeeds if enough
  // stock is left, so two customers can never buy the same last item.
  const reserved = [];
  for (const p of products) {
    const qty = wanted.get(String(p._id));
    const result = await Product.updateOne(
      { _id: p._id, stock: mongoose.trusted({ $gte: qty }) },
      { $inc: { stock: -qty } }
    );
    if (result.modifiedCount !== 1) {
      await restoreStock(reserved);
      const left = (await Product.findById(p._id))?.stock ?? 0;
      throw conflict(left > 0 ? `Only ${left} × ${p.name} left in stock` : `${p.name} is out of stock`);
    }
    reserved.push({ product: p._id, quantity: qty });
  }

  try {
    const orderItems = products.map((p) => ({
      product: p._id,
      name: p.name,
      image: p.image && !p.image.startsWith("data:") ? p.image : "",
      unit: p.unit,
      category: p.category,
      price: p.price,
      quantity: wanted.get(String(p._id)),
    }));
    const subtotal = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const deliveryFee = deliveryFeeFor(subtotal);

    let order;
    for (let attempt = 0; attempt < 3 && !order; attempt++) {
      try {
        order = await Order.create({
          orderNumber: Order.generateOrderNumber(),
          user: req.user._id,
          customer: { name: req.user.name, email: req.user.email, phone: req.user.phone },
          items: orderItems,
          subtotal,
          deliveryFee,
          total: subtotal + deliveryFee,
          shippingAddress: {
            fullName: address.fullName,
            phone: address.phone,
            line1: address.line1,
            line2: address.line2,
            city: address.city,
            state: address.state,
            pincode: address.pincode,
          },
          statusHistory: [{ status: "Pending", by: "customer" }],
        });
      } catch (err) {
        if (err.code !== 11000) throw err; // order number collision: try a new one
      }
    }
    if (!order) throw new HttpError(500, "Could not create the order. Please try again.");
    res.status(201).json({ order });
  } catch (err) {
    await restoreStock(reserved);
    throw err;
  }
});

// The logged-in customer's orders, newest first.
router.get("/mine", requireAuth, async (req, res) => {
  const { page, limit, skip } = paginate(req.query, 10, 50);
  const filter = { user: req.user._id };
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

const loadOrderFor = async (req) => {
  if (!isValidId(req.params.id)) throw notFound("Order not found");
  const order = await Order.findById(req.params.id);
  if (!order) throw notFound("Order not found");
  const isOwner = order.user && String(order.user) === String(req.user._id);
  if (!isOwner && req.user.role !== "admin") throw notFound("Order not found");
  return { order, isOwner };
};

router.get("/:id", requireAuth, async (req, res) => {
  const { order } = await loadOrderFor(req);
  res.json({ order, nextStatuses: Order.NEXT_STATUSES[order.status] || [] });
});

// Customer cancels their own order (only before it ships).
router.post("/:id/cancel", requireAuth, async (req, res) => {
  const { order, isOwner } = await loadOrderFor(req);
  if (!isOwner) throw forbidden("Only the customer can cancel from here");
  if (!Order.CUSTOMER_CANCELLABLE.includes(order.status)) {
    throw badRequest(`This order is ${order.status.toLowerCase()} and can no longer be cancelled`);
  }
  addHistory(order, "Cancelled", "customer");
  await order.save();
  await restoreStock(order.items);
  res.json({ order });
});

// ---- Admin ----

// GET /api/orders?status=Pending&q=GM-2612&page=1
router.get("/", requireAdmin, async (req, res) => {
  const filter = {};
  const status = str(req.query.status, 20);
  if (status && Order.STATUSES.includes(status)) filter.status = status;
  const q = str(req.query.q, 80);
  if (q) {
    const re = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ orderNumber: re }, { "customer.name": re }, { "customer.email": re }];
  }
  const { page, limit, skip } = paginate(req.query, 20, 100);
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

router.patch("/:id/status", requireAdmin, async (req, res) => {
  const { order } = await loadOrderFor(req);
  const status = str(req.body.status, 20);
  const allowed = Order.NEXT_STATUSES[order.status] || [];
  if (!allowed.includes(status)) {
    throw badRequest(
      allowed.length
        ? `A ${order.status} order can move to: ${allowed.join(", ")}`
        : `This order is ${order.status} and can't be changed`
    );
  }
  addHistory(order, status, "admin");
  await order.save();
  if (status === "Cancelled") await restoreStock(order.items);
  res.json({ order, nextStatuses: Order.NEXT_STATUSES[order.status] });
});

module.exports = router;
