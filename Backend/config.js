// All settings in one place. Values come from Backend/.env (see .env.example).
require("dotenv").config();

const isProd = process.env.NODE_ENV === "production";

const config = {
  isProd,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: "7d",
  cookieName: "gm_session",
  cookieMaxAgeMs: 7 * 24 * 60 * 60 * 1000,
  // Where the React app runs in development (only used for CORS).
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  // Login/register attempts allowed per IP address every 15 minutes.
  authRateLimit: Number(process.env.AUTH_RATE_LIMIT) || 20,

  // Shop rules
  currency: "INR",
  deliveryFee: 40,
  freeDeliveryMin: 499,
  lowStockThreshold: 5,
  maxQtyPerItem: 50,
};

module.exports = config;
