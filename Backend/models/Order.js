const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    // Display name of the customer, kept so old orders still read correctly
    // even if the account is later edited or deleted.
    user: {
      type: String,
      required: true,
      default: "Guest",
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    userEmail: { type: String, default: "" },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1 },
      },
    ],
    total: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Shipped", "Delivered", "Cancelled"],
      default: "Pending",
    },
  },
  { timestamps: true }
);

orderSchema.statics.STATUSES = ["Pending", "Shipped", "Delivered", "Cancelled"];

const Order = mongoose.model("Order", orderSchema);
module.exports = Order;
