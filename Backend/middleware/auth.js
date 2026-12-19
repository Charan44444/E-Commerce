const jwt = require("jsonwebtoken");
const config = require("../config");
const User = require("../models/User");
const { unauthorized, forbidden } = require("../utils/http");

const cookieOptions = () => ({
  httpOnly: true, // JavaScript in the page can't read it, so XSS can't steal it
  secure: config.isProd, // HTTPS only in production
  sameSite: "lax", // not sent on cross-site POSTs: blocks CSRF
  path: "/",
});

const signToken = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

const setAuthCookie = (res, user) => {
  res.cookie(config.cookieName, signToken(user), { ...cookieOptions(), maxAge: config.cookieMaxAgeMs });
};

const clearAuthCookie = (res) => res.clearCookie(config.cookieName, cookieOptions());

// Reads the session cookie and loads the user. Sets req.user (or leaves it null).
// The role always comes from the database, so promoting or demoting someone
// takes effect immediately.
const authenticate = async (req, res, next) => {
  req.user = null;
  const token = req.cookies?.[config.cookieName];
  if (!token) return next();

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    clearAuthCookie(res);
    return next();
  }

  const user = await User.findById(payload.sub);
  // Tokens issued before the last password change are no longer valid.
  const issuedAt = payload.iat * 1000;
  if (!user || (user.passwordChangedAt && issuedAt < user.passwordChangedAt.getTime() - 1000)) {
    clearAuthCookie(res);
    return next();
  }
  req.user = user;
  next();
};

const requireAuth = (req, res, next) => {
  if (!req.user) throw unauthorized();
  next();
};

const requireAdmin = (req, res, next) => {
  if (!req.user) throw unauthorized();
  if (req.user.role !== "admin") throw forbidden();
  next();
};

module.exports = { authenticate, requireAuth, requireAdmin, setAuthCookie, clearAuthCookie };
