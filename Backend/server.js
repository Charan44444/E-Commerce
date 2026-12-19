const mongoose = require("mongoose");
const config = require("./config");

if (!config.jwtSecret || config.jwtSecret.length < 32) {
  console.error("❌ JWT_SECRET is missing or too short (min 32 characters). Set it in Backend/.env (see .env.example).");
  process.exit(1);
}
if (!config.mongoUri) {
  console.error("❌ MONGO_URI is not set. Add it to Backend/.env (see .env.example).");
  process.exit(1);
}

const app = require("./app");
const runMigrations = require("./migrations");

async function start() {
  try {
    await mongoose.connect(config.mongoUri);
    console.log("✅ MongoDB connected");
    await runMigrations();
    await mongoose.syncIndexes();
  } catch (err) {
    console.error("❌ Could not start:", err.message);
    process.exit(1);
  }
  app.listen(config.port, () => console.log(`🚀 API running on http://localhost:${config.port}`));
}

start();
