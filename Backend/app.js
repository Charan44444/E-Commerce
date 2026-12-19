// Builds the Express app (no database connection or port here, so tests can reuse it).
const express = require("express");
const path = require("path");
const fs = require("fs");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const config = require("./config");
const { authenticate } = require("./middleware/auth");
const { notFoundHandler, errorHandler } = require("./middleware/errors");
const { router: uploadRouter, UPLOAD_DIR } = require("./routes/uploads");

// Query filters built from request data are treated as plain values, never as
// operators like $ne — a second line of defence against NoSQL injection.
mongoose.set("sanitizeFilter", true);

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1); // correct client IPs for rate limiting behind a proxy

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "img-src": ["'self'", "data:", "https:"],
      },
    },
  })
);
// Only needed when the frontend is served from another origin; with the Vite
// proxy (development) or the built app served below (production) it is same-origin.
app.use(cors({ origin: config.clientUrl, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use((req, res, next) => {
  if (req.body === undefined || req.body === null) req.body = {};
  next();
});
app.use(authenticate);

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/account", require("./routes/account"));
app.use("/api/products", require("./routes/products"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/uploads", uploadRouter);
app.use("/api", notFoundHandler);

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "7d", fallthrough: false }));

// Production: serve the built React app (run `npm run build` in Frontend first).
const clientDist = path.join(__dirname, "..", "Frontend", "dist");
if (config.isProd && fs.existsSync(clientDist)) {
  app.use(express.static(clientDist, { index: false }));
  app.get(/^(?!\/api\/|\/uploads\/).*/, (req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
