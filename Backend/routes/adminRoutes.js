const express = require("express");
const router = express.Router();
const Admin = require("../models/Admin");

router.post("/register", async (req, res) => {
  try {
    const admin = new Admin(req.body);
    await admin.save();
    res.status(201).json({ message: "Admin created successfully" });
  } catch (err) {
    res.status(400).json({ error: "Error creating admin", details: err });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email, password });
  if (!admin) {
    return res.status(401).json({ message: "Invalid credentials" });
  }
  res.json({ message: "Login successful", admin });
});

module.exports = router;
