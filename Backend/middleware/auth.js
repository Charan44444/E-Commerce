const jwt = require("jsonwebtoken");

const TOKEN_TTL = "7d";

const signToken = (id, role) =>
  jwt.sign({ id: String(id), role }, process.env.JWT_SECRET, { expiresIn: TOKEN_TTL });

// Reads "Authorization: Bearer <token>" and sets req.auth = { id, role } when valid.
const readToken = (req) => {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
};

const requireRole = (...roles) => (req, res, next) => {
  const payload = readToken(req);
  if (!payload) {
    return res.status(401).json({ message: "Please log in to continue" });
  }
  if (!roles.includes(payload.role)) {
    return res.status(403).json({ message: "You are not allowed to do this" });
  }
  req.auth = payload;
  next();
};

const optionalAuth = (req, res, next) => {
  req.auth = readToken(req);
  next();
};

module.exports = {
  signToken,
  requireUser: requireRole("user"),
  requireAdmin: requireRole("admin"),
  optionalAuth,
};
