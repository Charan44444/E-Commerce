// The logged-in user's own profile, password and delivery addresses.
const express = require("express");
const User = require("../models/User");
const { requireAuth, setAuthCookie } = require("../middleware/auth");
const { hashPassword, checkPassword } = require("../utils/password");
const { str, normalizePhone, isPhone, isPincode, isValidId, checkNewPassword } = require("../utils/validate");
const { badRequest, notFound } = require("../utils/http");

const router = express.Router();
router.use(requireAuth);

const MAX_ADDRESSES = 10;

router.patch("/profile", async (req, res) => {
  const user = req.user;
  if (req.body.name !== undefined) {
    const name = str(req.body.name, 80);
    if (!name) throw badRequest("Name cannot be empty");
    user.name = name;
  }
  if (req.body.phone !== undefined) {
    const phone = normalizePhone(req.body.phone);
    if (!isPhone(phone)) throw badRequest("Please enter a valid 10-digit mobile number");
    user.phone = phone;
  }
  await user.save();
  res.json({ user });
});

router.post("/password", async (req, res) => {
  const currentPassword = str(req.body.currentPassword, 128);
  const newPassword = str(req.body.newPassword, 128);

  const user = await User.findById(req.user._id).select("+password");
  const { ok } = await checkPassword(currentPassword, user.password);
  if (!ok) throw badRequest("Your current password is incorrect");
  checkNewPassword(newPassword);
  if (newPassword === currentPassword) throw badRequest("Choose a password different from the current one");

  user.password = await hashPassword(newPassword);
  user.passwordChangedAt = new Date(); // logs out every other device
  await user.save();
  setAuthCookie(res, user); // keep this device logged in
  res.json({ message: "Password updated" });
});

// ---- Addresses ----

const readAddress = (body) => {
  const address = {
    label: str(body.label, 30) || "Home",
    fullName: str(body.fullName, 80),
    phone: normalizePhone(body.phone),
    line1: str(body.line1, 150),
    line2: str(body.line2, 150),
    city: str(body.city, 60),
    state: str(body.state, 60),
    pincode: str(body.pincode, 6),
  };
  if (!address.fullName) throw badRequest("Full name is required");
  if (!isPhone(address.phone)) throw badRequest("Enter a valid 10-digit mobile number");
  if (!address.line1) throw badRequest("Address line 1 is required");
  if (!address.city) throw badRequest("City is required");
  if (!address.state) throw badRequest("State is required");
  if (!isPincode(address.pincode)) throw badRequest("PIN code must be 6 digits");
  return address;
};

const makeDefault = (user, addressId) => {
  user.addresses.forEach((a) => {
    a.isDefault = String(a._id) === String(addressId);
  });
};

router.get("/addresses", (req, res) => {
  res.json({ addresses: req.user.addresses });
});

router.post("/addresses", async (req, res) => {
  const user = req.user;
  if (user.addresses.length >= MAX_ADDRESSES) throw badRequest(`You can save up to ${MAX_ADDRESSES} addresses`);
  user.addresses.push(readAddress(req.body));
  const added = user.addresses[user.addresses.length - 1];
  if (req.body.isDefault === true || user.addresses.length === 1) makeDefault(user, added._id);
  await user.save();
  res.status(201).json({ address: added, addresses: user.addresses });
});

const findAddress = (user, id) => {
  if (!isValidId(id)) throw notFound("Address not found");
  const address = user.addresses.id(id);
  if (!address) throw notFound("Address not found");
  return address;
};

router.put("/addresses/:id", async (req, res) => {
  const user = req.user;
  const address = findAddress(user, req.params.id);
  address.set(readAddress(req.body));
  if (req.body.isDefault === true) makeDefault(user, address._id);
  await user.save();
  res.json({ address, addresses: user.addresses });
});

router.post("/addresses/:id/default", async (req, res) => {
  const user = req.user;
  const address = findAddress(user, req.params.id);
  makeDefault(user, address._id);
  await user.save();
  res.json({ addresses: user.addresses });
});

router.delete("/addresses/:id", async (req, res) => {
  const user = req.user;
  const address = findAddress(user, req.params.id);
  const wasDefault = address.isDefault;
  address.deleteOne();
  if (wasDefault && user.addresses.length) user.addresses[0].isDefault = true;
  await user.save();
  res.json({ addresses: user.addresses });
});

module.exports = router;
