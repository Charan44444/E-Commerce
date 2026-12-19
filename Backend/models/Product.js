const mongoose = require("mongoose");
const crypto = require("crypto");

const slugify = (text) =>
  String(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "product";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Product name is required"], trim: true, maxlength: 120 },
    // URL-friendly name, e.g. /product/fresh-tomatoes-3f9a
    slug: { type: String, unique: true, sparse: true },
    description: { type: String, default: "", maxlength: 2000 },
    category: { type: String, trim: true, default: "Other", maxlength: 50 },
    price: { type: Number, required: [true, "Price is required"], min: [0, "Price cannot be negative"] },
    // Optional "maximum retail price": when higher than price, a discount is shown.
    mrp: { type: Number, min: [0, "MRP cannot be negative"] },
    unit: { type: String, trim: true, default: "", maxlength: 30 }, // "1 kg", "500 ml", "6 pcs"
    stock: {
      type: Number,
      default: 0,
      min: [0, "Stock cannot be negative"],
      validate: { validator: Number.isInteger, message: "Stock must be a whole number" },
    },
    image: { type: String, default: "" },
    isActive: { type: Boolean, default: true }, // hidden from the shop when false
    featured: { type: Boolean, default: false }, // shown on the home page
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false, transform: (doc, ret) => { delete ret.id; return ret; } },
  }
);

productSchema.virtual("inStock").get(function () {
  return this.stock > 0;
});

productSchema.virtual("discountPercent").get(function () {
  return this.mrp && this.mrp > this.price ? Math.round(((this.mrp - this.price) / this.mrp) * 100) : 0;
});

productSchema.pre("validate", function () {
  if (!this.slug || this.isModified("name")) {
    this.slug = `${slugify(this.name)}-${crypto.randomBytes(2).toString("hex")}`;
  }
  if (this.mrp != null && this.mrp < this.price) {
    this.invalidate("mrp", "MRP must be greater than or equal to the selling price");
  }
});

productSchema.index({ category: 1, isActive: 1 });

productSchema.statics.slugify = slugify;

module.exports = mongoose.model("Product", productSchema);
