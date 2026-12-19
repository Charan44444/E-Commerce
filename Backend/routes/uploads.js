// Product image uploads (admin only). Files are saved in Backend/uploads and
// served at /uploads/<file>. Only the URL is stored on the product.
const express = require("express");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const { requireAdmin } = require("../middleware/auth");
const { badRequest } = require("../utils/http");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
const TYPES = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif" };

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    // Random names: never trust the uploaded file name.
    filename: (req, file, cb) => cb(null, crypto.randomBytes(12).toString("hex") + TYPES[file.mimetype]),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (TYPES[file.mimetype]) cb(null, true);
    else cb(badRequest("Only JPG, PNG, WebP or GIF images are allowed"));
  },
});

const router = express.Router();

router.post("/", requireAdmin, upload.single("image"), (req, res) => {
  if (!req.file) throw badRequest("Choose an image to upload");
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

module.exports = { router, UPLOAD_DIR };
