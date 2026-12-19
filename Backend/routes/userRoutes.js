const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const User = require("../models/User");
const { signToken, requireUser, requireAdmin } = require("../middleware/auth");
const { hashPassword, checkPassword } = require("../utils/password");
const { str, isValidId } = require("../utils/validate");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Create a new user (Signup)
router.post("/signup", async (req, res) => {
  const name = str(req.body.name);
  const email = str(req.body.email).toLowerCase();
  const password = str(req.body.password);
  const mobile = str(req.body.mobile);
  const profile = str(req.body.profile);

  if (!name || !email || !password || !mobile) {
    return res.status(400).json({ message: "Name, email, password and phone number are required" });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ message: "Please enter a valid email address" });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }
  if (await User.exists({ email })) {
    return res.status(409).json({ message: "An account with this email already exists" });
  }

  try {
    const user = await User.create({ name, email, password: await hashPassword(password), mobile, profile });
    res.status(201).json({ message: "User created successfully", user });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }
    console.error("Signup error:", error);
    res.status(500).json({ message: "Signup failed" });
  }
});

// User Login
router.post("/login", async (req, res) => {
  const email = str(req.body.email).toLowerCase();
  const password = str(req.body.password);
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  try {
    const user = await User.findOne({ email });
    const { ok, needsRehash } = await checkPassword(password, user?.password);
    if (!ok) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (needsRehash) {
      user.password = await hashPassword(password);
      await user.save();
    }
    res.json({ message: "Login successful", token: signToken(user._id, "user"), user });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Login failed" });
  }
});

// The logged-in user's own profile
router.get("/me", requireUser, async (req, res) => {
  const user = await User.findById(req.auth.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json(user);
});

// ---- Admin only ----

router.get("/", requireAdmin, async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (error) {
    console.error("Fetch users error:", error);
    res.status(500).json({ message: "Failed to fetch users" });
  }
});

router.put("/:id", requireAdmin, async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ message: "User not found" });
  }

  const update = {};
  for (const field of ["name", "mobile", "profile"]) {
    if (typeof req.body[field] === "string") update[field] = req.body[field].trim();
  }
  if (typeof req.body.email === "string") {
    const email = req.body.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: "Please enter a valid email address" });
    }
    if (await User.exists({ email, _id: mongoose.trusted({ $ne: req.params.id }) })) {
      return res.status(409).json({ message: "Another account already uses this email" });
    }
    update.email = email;
  }
  // A blank password means "keep the current one".
  const password = str(req.body.password);
  if (password) {
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }
    update.password = await hashPassword(password);
  }
  if (update.name === "" || update.mobile === "") {
    return res.status(400).json({ message: "Name and phone number cannot be empty" });
  }

  try {
    const updatedUser = await User.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ message: "User updated", updatedUser });
  } catch (error) {
    console.error("Update user error:", error);
    res.status(500).json({ message: "Update failed" });
  }
});

router.delete("/:id", requireAdmin, async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ message: "User not found" });
  }
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id);
    if (!deletedUser) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Delete user error:", error);
    res.status(500).json({ message: "Delete failed" });
  }
});

module.exports = router;
