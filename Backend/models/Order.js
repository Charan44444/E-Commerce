const mongoose = require("mongoose");
const crypto = require("crypto");

const STATUSES = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];

// Which status an order may move to next.
const NEXT_STATUSES = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Shipped", "Cancelled"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};

// Customers may cancel until the order has shipped.
const CUSTOMER_CANCELLABLE = ["Pending", "Confirmed"];

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    // A copy of the product as it was when ordered, so later edits or deletions
    // never change past orders.
    name: { type: String, required: true },
    image: { type: String, default: "" },
    unit: { type: String, default: "" },
    category: { type: String, default: "" },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true, sparse: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    customer: {
      name: { type: String, default: "Guest" },
      email: { type: String, default: "" },
      phone: { type: String, default: "" },
    },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, default: 0 },
    total: { type: Number, required: true },
    shippingAddress: {
      fullName: String,
      phone: String,
      line1: String,
      line2: String,
      city: String,
      state: String,
      pincode: String,
    },
    paymentMethod: { type: String, enum: ["COD"], default: "COD" },
    paymentStatus: { type: String, enum: ["Pending", "Paid", "Refunded"], default: "Pending" },
    status: { type: String, enum: STATUSES, default: "Pending", index: true },
    statusHistory: [
      {
        _id: false,
        status: { type: String, enum: STATUSES },
        at: { type: Date, default: Date.now },
        by: { type: String, enum: ["customer", "admin", "system"], default: "system" },
      },
    ],
  },
  { timestamps: true }
);

orderSchema.set("toJSON", { versionKey: false });

// e.g. GM-261219-4F7K
orderSchema.statics.generateOrderNumber = (date = new Date()) => {
  const ymd = date.toISOString().slice(2, 10).replace(/-/g, "");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase().slice(0, 5);
  return `GM-${ymd}-${suffix}`;
};

orderSchema.statics.STATUSES = STATUSES;
orderSchema.statics.NEXT_STATUSES = NEXT_STATUSES;
orderSchema.statics.CUSTOMER_CANCELLABLE = CUSTOMER_CANCELLABLE;

module.exports = mongoose.model("Order", orderSchema);
