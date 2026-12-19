const mongoose = require("mongoose");
const { badRequest } = require("./http");

// Request bodies are untrusted JSON. Anything that should be text is forced to a
// trimmed string, so objects such as { "$ne": null } never reach a database query.
const str = (value, max = 500) => (typeof value === "string" ? value.trim().slice(0, max) : "");

const isValidId = (id) => typeof id === "string" && mongoose.Types.ObjectId.isValid(id) && /^[a-f\d]{24}$/i.test(id);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const isEmail = (v) => EMAIL_RE.test(v);

// Accepts "98765 43210", "+91 9876543210", "09876543210" -> "9876543210"
const normalizePhone = (value) => {
  let digits = str(value).replace(/[\s\-()]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
};
const isPhone = (v) => /^[6-9]\d{9}$/.test(v);

const isPincode = (v) => /^\d{6}$/.test(v);

const PASSWORD_MIN = 8;
const checkNewPassword = (password) => {
  if (password.length < PASSWORD_MIN) throw badRequest(`Password must be at least ${PASSWORD_MIN} characters`);
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw badRequest("Password must contain at least one letter and one number");
  }
};

// ?page=2&limit=20 -> { page, limit, skip }, with sane bounds.
const paginate = (query, defaultLimit = 12, maxLimit = 60) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = {
  str,
  isValidId,
  isEmail,
  normalizePhone,
  isPhone,
  isPincode,
  checkNewPassword,
  paginate,
  escapeRegex,
};
