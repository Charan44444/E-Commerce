const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const config = require("../config");
const { requireAdmin } = require("../middleware/auth");
const { str, isValidId, paginate, escapeRegex } = require("../utils/validate");
const { badRequest, notFound } = require("../utils/http");

const router = express.Router();

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1, name: 1 },
  price_desc: { price: -1, name: 1 },
  name: { name: 1 },
};

/**
 * GET /api/products
 *   ?q=tomato        search name, description and category
 *   ?category=Fruits
 *   ?sort=newest|price_asc|price_desc|name
 *   ?inStock=1  ?featured=1
 *   ?page=1&limit=12
 *   ?ids=a,b,c       fetch specific products (used to refresh the cart)
 * Admins may add ?all=1 to include hidden products, and ?lowStock=1.
 */
router.get("/", async (req, res) => {
  const isAdmin = req.user?.role === "admin";
  const filter = {};
  if (!(isAdmin && req.query.all === "1")) filter.isActive = true;

  if (typeof req.query.ids === "string") {
    const ids = req.query.ids.split(",").filter(isValidId).slice(0, 100);
    const items = await Product.find({ ...filter, _id: mongoose.trusted({ $in: ids }) });
    return res.json({ items, total: items.length, page: 1, pages: 1 });
  }

  const q = str(req.query.q, 80);
  if (q) {
    const re = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: re }, { description: re }, { category: re }];
  }
  const category = str(req.query.category, 50);
  if (category) filter.category = category;
  if (req.query.inStock === "1") filter.stock = mongoose.trusted({ $gt: 0 });
  if (req.query.featured === "1") filter.featured = true;
  if (isAdmin && req.query.lowStock === "1") filter.stock = mongoose.trusted({ $lte: config.lowStockThreshold });

  const sort = SORTS[req.query.sort] || SORTS.newest;
  const { page, limit, skip } = paginate(req.query, 12, 100);

  // Operator objects ($gt, $in, ...) built here are marked trusted so that
  // mongoose's sanitizeFilter (which neutralises operators coming from
  // requests) leaves them alone.
  const [items, total] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

// Categories that have visible products, with counts.
router.get("/categories", async (req, res) => {
  const rows = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
  res.json({ categories: rows.map((r) => ({ name: r._id || "Other", count: r.count })) });
});

// GET /api/products/:idOrSlug
router.get("/:key", async (req, res) => {
  const { key } = req.params;
  const product = isValidId(key) ? await Product.findById(key) : await Product.findOne({ slug: str(key, 100) });
  const isAdmin = req.user?.role === "admin";
  if (!product || (!product.isActive && !isAdmin)) throw notFound("Product not found");
  res.json({ product });
});

// ---- Admin ----

const IMAGE_RE = /^(\/uploads\/[\w.-]+|https?:\/\/\S+|data:image\/(png|jpe?g|webp|gif);base64,[\w+/=]+)$/;

// Copies allowed fields from the body onto the product. With `partial`,
// fields that are not in the body are left unchanged.
const applyFields = (product, body, partial) => {
  const has = (k) => body[k] !== undefined;
  const num = (k) => {
    const n = Number(body[k]);
    if (body[k] === "" || body[k] === null || !Number.isFinite(n)) throw badRequest(`${k} must be a number`);
    return n;
  };

  if (!partial || has("name")) product.name = str(body.name, 120);
  if (!partial || has("description")) product.description = str(body.description, 2000);
  if (!partial || has("category")) product.category = str(body.category, 50) || "Other";
  if (!partial || has("unit")) product.unit = str(body.unit, 30);
  if (!partial || has("price")) product.price = num("price");
  if (has("mrp")) product.mrp = body.mrp === "" || body.mrp === null ? undefined : num("mrp");
  if (!partial || has("stock")) product.stock = has("stock") ? num("stock") : 0;
  if (has("isActive")) product.isActive = body.isActive === true;
  if (has("featured")) product.featured = body.featured === true;
  if (has("image")) {
    const image = typeof body.image === "string" ? body.image.trim() : "";
    if (image && !IMAGE_RE.test(image)) throw badRequest("Image must be an uploaded file or an http(s) URL");
    product.image = image;
  }
};

router.post("/", requireAdmin, async (req, res) => {
  const product = new Product();
  applyFields(product, req.body, false);
  await product.save();
  res.status(201).json({ product });
});

router.put("/:id", requireAdmin, async (req, res) => {
  if (!isValidId(req.params.id)) throw notFound("Product not found");
  const product = await Product.findById(req.params.id);
  if (!product) throw notFound("Product not found");
  applyFields(product, req.body, true);
  await product.save();
  res.json({ product });
});

// Past orders keep their own copy of name and price, so deleting is safe.
// To hide a product temporarily, set isActive: false instead.
router.delete("/:id", requireAdmin, async (req, res) => {
  if (!isValidId(req.params.id)) throw notFound("Product not found");
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw notFound("Product not found");
  res.json({ message: "Product deleted" });
});

module.exports = router;
