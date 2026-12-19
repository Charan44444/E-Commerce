const express = require("express");
const { rateLimit } = require("express-rate-limit");
const config = require("../config");
const User = require("../models/User");
const { setAuthCookie, clearAuthCookie } = require("../middleware/auth");
const { hashPassword, checkPassword } = require("../utils/password");
const { str, isEmail, normalizePhone, isPhone, checkNewPassword } = require("../utils/validate");
const { badRequest, unauthorized, conflict } = require("../utils/http");

const router = express.Router();

// Slows down password guessing: limited attempts per IP every 15 minutes.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.authRateLimit,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many attempts. Please wait a few minutes and try again." },
});

router.post("/register", authLimiter, async (req, res) => {
  const name = str(req.body.name, 80);
  const email = str(req.body.email, 120).toLowerCase();
  const password = str(req.body.password, 128);
  const phone = normalizePhone(req.body.phone);

  if (!name) throw badRequest("Please enter your name");
  if (!isEmail(email)) throw badRequest("Please enter a valid email address");
  if (!isPhone(phone)) throw badRequest("Please enter a valid 10-digit mobile number");
  checkNewPassword(password);
  if (await User.exists({ email })) throw conflict("An account with this email already exists");

  const user = await User.create({ name, email, phone, password: await hashPassword(password) });
  setAuthCookie(res, user);
  res.status(201).json({ user });
});

router.post("/login", authLimiter, async (req, res) => {
  const email = str(req.body.email, 120).toLowerCase();
  const password = str(req.body.password, 128);
  if (!email || !password) throw badRequest("Please enter your email and password");

  const user = await User.findOne({ email }).select("+password");
  const { ok, needsRehash } = await checkPassword(password, user?.password);
  if (!ok) throw unauthorized("Incorrect email or password");

  if (needsRehash) {
    user.password = await hashPassword(password);
    await user.save();
  }
  setAuthCookie(res, user);
  res.json({ user });
});

router.post("/logout", (req, res) => {
  clearAuthCookie(res);
  res.json({ message: "Logged out" });
});

// Who is logged in? { user } when logged in, { user: null } when not.
// (Not a 401: being logged out is normal for a shop visitor, not an error.)
router.get("/me", (req, res) => {
  res.json({ user: req.user || null });
});

module.exports = router;
