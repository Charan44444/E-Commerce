const Product = require("../models/Product");


const getProducts = async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


const addProduct = async (req, res) => {
  const { name, description, image, inStock, price } = req.body;
  try {
    const product = new Product({ name, description, image, inStock, price });
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

module.exports = {
  getProducts,
  addProduct,
};
