const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  image: String, // base64 or URL
  inStock: { type: Boolean, default: true },
  price: { type: Number, required: true },
});

module.exports = mongoose.model("Product", productSchema);
