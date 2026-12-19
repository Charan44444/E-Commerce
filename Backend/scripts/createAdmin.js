// Creates an admin account, or promotes an existing account to admin.
//
//   npm run create-admin -- --email you@example.com --name "Your Name" --password "Secret123"
//   npm run create-admin -- --email existing@example.com          (promote existing user)
const mongoose = require("mongoose");
const config = require("../config");
const User = require("../models/User");
const { hashPassword } = require("../utils/password");
const { isEmail, checkNewPassword } = require("../utils/validate");

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};

(async () => {
  const email = (arg("email") || "").trim().toLowerCase();
  const name = (arg("name") || "").trim();
  const password = arg("password") || "";

  if (!isEmail(email)) {
    console.error('Usage: npm run create-admin -- --email you@example.com [--name "Your Name"] [--password "Secret123"]');
    process.exit(1);
  }

  await mongoose.connect(config.mongoUri);
  try {
    let user = await User.findOne({ email });
    if (password) checkNewPassword(password);

    if (user) {
      user.role = "admin";
      if (name) user.name = name;
      if (password) {
        user.password = await hashPassword(password);
        user.passwordChangedAt = new Date();
      }
      await user.save();
      console.log(`✅ ${email} is now an admin.`);
    } else {
      if (!password || !name) {
        throw new Error("No account with that email exists. Pass --name and --password to create one.");
      }
      user = await User.create({ name, email, password: await hashPassword(password), role: "admin" });
      console.log(`✅ Admin account created for ${email}. Log in at /login.`);
    }
  } catch (err) {
    console.error("❌", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
