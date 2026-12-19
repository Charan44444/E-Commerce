const Product = require("../models/Product");
const { str, isValidId } = require("../utils/validate");

const getProducts = async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    console.error("Fetch products error:", err);
    res.status(500).json({ message: "Failed to fetch products" });
  }
};

const getProduct = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ message: "Product not found" });
  }
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json(product);
};

// Turns a request body into product fields. With `partial`, missing fields are
// left out (for updates) instead of being filled with defaults.
const readProductFields = (body, partial) => {
  const fields = {};
  const has = (key) => body[key] !== undefined;

  if (!partial || has("name")) {
    const name = str(body.name);
    if (!name) return { error: "Product name is required" };
    fields.name = name;
  }
  if (!partial || has("price")) {
    const price = Number(body.price);
    if (body.price === "" || !Number.isFinite(price) || price < 0) {
      return { error: "Price must be a number of 0 or more" };
    }
    fields.price = price;
  }
  if (!partial || has("description")) fields.description = str(body.description);
  if (!partial || has("image")) fields.image = str(body.image);
  if (!partial || has("inStock")) fields.inStock = body.inStock !== false;
  if (!partial || has("category")) fields.category = str(body.category) || "Other Products";
  return { fields };
};

const addProduct = async (req, res) => {
  const { fields, error } = readProductFields(req.body, false);
  if (error) return res.status(400).json({ message: error });
  try {
    const product = await Product.create(fields);
    res.status(201).json(product);
  } catch (err) {
    console.error("Add product error:", err);
    res.status(400).json({ message: "Could not add product" });
  }
};

const updateProduct = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ message: "Product not found" });
  }
  const { fields, error } = readProductFields(req.body, true);
  if (error) return res.status(400).json({ message: error });
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, fields, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (err) {
    console.error("Update product error:", err);
    res.status(400).json({ message: "Could not update product" });
  }
};

// Past orders keep their own copy of name and price, so deleting a product
// does not change order history.
const deleteProduct = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ message: "Product not found" });
  }
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json({ message: "Product deleted" });
};

module.exports = {
  getProducts,
  getProduct,
  addProduct,
  updateProduct,
  deleteProduct,
};
