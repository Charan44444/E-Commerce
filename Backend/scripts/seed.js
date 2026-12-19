// Adds a starter catalogue of grocery products. Products whose name already
// exists are skipped, so it is safe to run more than once.
//
//   npm run seed
const mongoose = require("mongoose");
const config = require("../config");
const fs = require("fs");
const path = require("path");
const Product = require("../models/Product");
const { UPLOAD_DIR } = require("../routes/uploads");

// Photos in Backend/seed-images (credits in seed-images/CREDITS.md), by product name.
const IMAGES_DIR = path.join(__dirname, "..", "seed-images");
const IMAGES = {
  "banana robusta": "banana", "shimla apple": "apple", "alphonso mango": "mango", pomegranate: "pomegranate",
  "tomato hybrid": "tomato", tomatoes: "tomatoes-loose", tomato: "tomatoes-loose", onion: "onion", potato: "potato",
  "fresh spinach": "spinach", spinach: "spinach", "green capsicum": "capsicum", brinjal: "brinjal", eggplant: "brinjal",
  "toned milk": "milk", "farm fresh eggs": "eggs", paneer: "paneer", curd: "curd",
  "whole wheat bread": "bread", "butter croissant": "croissant", "basmati rice": "rice", "whole wheat atta": "atta",
  "toor dal": "dal", "sunflower oil": "oil", "salted potato chips": "chips", "roasted almonds": "almonds",
  "assam tea": "tea", "orange juice": "orange-juice", "dishwash liquid": "dishwash",
};

const P = (category, name, unit, price, mrp, stock, description, featured = false) => ({
  category, name, unit, price, mrp, stock, description, featured,
});

const PRODUCTS = [
  P("Fruits", "Banana Robusta", "1 dozen", 59, 70, 80, "Naturally ripened, sweet and creamy bananas. Great for breakfast and smoothies.", true),
  P("Fruits", "Shimla Apple", "1 kg", 189, 220, 40, "Crisp, juicy apples from the hills of Himachal Pradesh.", true),
  P("Fruits", "Alphonso Mango", "1 kg", 349, 399, 15, "The king of mangoes: rich, aromatic and fibre-free."),
  P("Fruits", "Pomegranate", "500 g", 129, 150, 30, "Ruby-red arils packed with antioxidants."),
  P("Vegetables", "Tomato Hybrid", "1 kg", 38, 45, 120, "Firm, red tomatoes for curries, salads and chutneys.", true),
  P("Vegetables", "Onion", "1 kg", 42, 50, 150, "Everyday cooking essential with a sharp, sweet flavour."),
  P("Vegetables", "Potato", "1 kg", 35, 40, 140, "Versatile potatoes for frying, boiling and baking."),
  P("Vegetables", "Fresh Spinach", "250 g", 25, null, 25, "Tender green spinach leaves, washed and bundled."),
  P("Vegetables", "Green Capsicum", "500 g", 48, 60, 35, "Crunchy bell peppers for stir-fries and pizzas."),
  P("Dairy & Eggs", "Toned Milk", "1 L", 56, null, 60, "Pasteurised toned milk, delivered fresh every morning.", true),
  P("Dairy & Eggs", "Farm Fresh Eggs", "12 pcs", 89, 99, 50, "Protein-rich brown eggs from free-range hens."),
  P("Dairy & Eggs", "Paneer", "200 g", 95, 110, 20, "Soft, fresh cottage cheese for curries and tikka."),
  P("Dairy & Eggs", "Curd", "400 g", 45, null, 30, "Thick, creamy set curd made from toned milk."),
  P("Bakery", "Whole Wheat Bread", "400 g", 50, 55, 25, "Soft whole wheat bread with no added maida."),
  P("Bakery", "Butter Croissant", "2 pcs", 99, 120, 4, "Flaky, buttery croissants baked daily."),
  P("Staples", "Basmati Rice", "5 kg", 549, 699, 40, "Long-grain aged basmati rice with a rich aroma.", true),
  P("Staples", "Whole Wheat Atta", "5 kg", 249, 290, 45, "Stone-ground chakki atta for soft rotis."),
  P("Staples", "Toor Dal", "1 kg", 159, 180, 35, "Unpolished split pigeon peas, rich in protein."),
  P("Staples", "Sunflower Oil", "1 L", 145, 175, 30, "Light, refined sunflower oil for everyday cooking."),
  P("Snacks", "Salted Potato Chips", "150 g", 40, null, 60, "Classic crispy salted chips."),
  P("Snacks", "Roasted Almonds", "200 g", 249, 299, 3, "Crunchy California almonds, lightly roasted."),
  P("Beverages", "Assam Tea", "500 g", 245, 280, 25, "Strong, malty Assam tea leaves for the perfect chai."),
  P("Beverages", "Orange Juice", "1 L", 119, 135, 0, "100% orange juice with no added sugar."),
  P("Household", "Dishwash Liquid", "750 ml", 129, 149, 40, "Lemon-powered dishwash liquid that cuts grease fast."),
];

// Adds any missing products; returns how many were added. (Expects an open connection.)
async function seedProducts() {
  let added = 0;
  for (const data of PRODUCTS) {
    const exists = await Product.exists({ name: new RegExp(`^${data.name}$`, "i") });
    if (exists) continue;
    await Product.create({ ...data, mrp: data.mrp ?? undefined });
    added++;
  }
  return added;
}

// Gives a photo to every product that has none and whose name has one above.
// Products that already have an image (e.g. uploaded by an admin) are left alone.
async function attachImages() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  let attached = 0;
  for (const p of await Product.find({ image: mongoose.trusted({ $in: ["", null] }) })) {
    const file = IMAGES[p.name.trim().toLowerCase()];
    if (!file) continue;
    const target = `demo-${file}.webp`;
    fs.copyFileSync(path.join(IMAGES_DIR, `${file}.webp`), path.join(UPLOAD_DIR, target));
    p.image = `/uploads/${target}`;
    await p.save();
    attached++;
  }
  return attached;
}

module.exports = { seedProducts, attachImages, PRODUCTS };

// Run directly: npm run seed
if (require.main === module) {
  (async () => {
    await mongoose.connect(config.mongoUri);
    const added = await seedProducts();
    const photos = await attachImages();
    console.log(`✅ Added ${added} product(s); ${PRODUCTS.length - added} already existed. Photos added to ${photos}.`);
    await mongoose.disconnect();
  })().catch((err) => {
    console.error("❌", err.message);
    process.exit(1);
  });
}
