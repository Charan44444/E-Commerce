const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema({
  label: { type: String, trim: true, default: "Home", maxlength: 30 },
  fullName: { type: String, required: [true, "Full name is required"], trim: true, maxlength: 80 },
  phone: {
    type: String,
    required: [true, "Phone number is required"],
    match: [/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"],
  },
  line1: { type: String, required: [true, "Address line 1 is required"], trim: true, maxlength: 150 },
  line2: { type: String, trim: true, default: "", maxlength: 150 },
  city: { type: String, required: [true, "City is required"], trim: true, maxlength: 60 },
  state: { type: String, required: [true, "State is required"], trim: true, maxlength: 60 },
  pincode: { type: String, required: [true, "PIN code is required"], match: [/^\d{6}$/, "PIN code must be 6 digits"] },
  isDefault: { type: Boolean, default: false },
});

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: "" },
    // select: false -> the hash is only loaded when a query explicitly asks for it
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ["customer", "admin"], default: "customer" },
    addresses: { type: [addressSchema], default: [] },
    passwordChangedAt: { type: Date },
  },
  { timestamps: true }
);

userSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.passwordChangedAt;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
