const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  price: { type: Number, required: true, min: 0 },
  image: { type: String, default: "" },
  inStock: { type: Boolean, default: true },
  category: {
    type: String,
    trim: true,
    default: "Other Products",
  },
});

module.exports = mongoose.model("Product", productSchema);
