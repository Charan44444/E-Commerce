const bcrypt = require("bcryptjs");

const isHashed = (value) => typeof value === "string" && /^\$2[aby]\$\d{2}\$/.test(value);

const hashPassword = (plain) => bcrypt.hash(plain, 10);

// Accounts created before passwords were hashed still hold plain text.
// Accept them once, and let the caller re-save the account with a hash.
const checkPassword = async (plain, stored) => {
  if (!stored) return { ok: false, needsRehash: false };
  if (isHashed(stored)) return { ok: await bcrypt.compare(plain, stored), needsRehash: false };
  const ok = plain === stored;
  return { ok, needsRehash: ok };
};

module.exports = { hashPassword, checkPassword };
