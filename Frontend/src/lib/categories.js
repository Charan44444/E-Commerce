import {
  Apple,
  Carrot,
  Milk,
  Croissant,
  Wheat,
  Cookie,
  Coffee,
  SprayCan,
  ShoppingBasket,
} from "lucide-react";
import fruitsPhoto from "../assets/photos/apple.webp";
import vegetablesPhoto from "../assets/photos/capsicum.webp";
import dairyPhoto from "../assets/photos/milk.webp";
import bakeryPhoto from "../assets/photos/croissant.webp";
import staplesPhoto from "../assets/photos/rice.webp";
import snacksPhoto from "../assets/photos/chips.webp";
import beveragesPhoto from "../assets/photos/orange-juice.webp";
import householdPhoto from "../assets/photos/dishwash.webp";

// Icon, tint and photo for each category. Unknown categories fall back to a
// basket icon (no photo). Photos: Wikimedia Commons, see Backend/seed-images/CREDITS.md.
const CATEGORY_STYLES = {
  fruits: { Icon: Apple, bg: "#fef2f2", fg: "#dc2626", photo: fruitsPhoto },
  vegetables: { Icon: Carrot, bg: "#fff7ed", fg: "#ea580c", photo: vegetablesPhoto },
  "dairy & eggs": { Icon: Milk, bg: "#eff6ff", fg: "#2563eb", photo: dairyPhoto },
  dairy: { Icon: Milk, bg: "#eff6ff", fg: "#2563eb", photo: dairyPhoto },
  bakery: { Icon: Croissant, bg: "#fefce8", fg: "#ca8a04", photo: bakeryPhoto },
  staples: { Icon: Wheat, bg: "#fffbeb", fg: "#b45309", photo: staplesPhoto },
  snacks: { Icon: Cookie, bg: "#fdf4ff", fg: "#c026d3", photo: snacksPhoto },
  beverages: { Icon: Coffee, bg: "#f5f3ff", fg: "#7c3aed", photo: beveragesPhoto },
  household: { Icon: SprayCan, bg: "#ecfeff", fg: "#0891b2", photo: householdPhoto },
};

const FALLBACK = { Icon: ShoppingBasket, bg: "#f0fdf4", fg: "#16a34a" };

export const categoryStyle = (name) => CATEGORY_STYLES[String(name || "").toLowerCase()] || FALLBACK;

export const SUGGESTED_CATEGORIES = [
  "Fruits",
  "Vegetables",
  "Dairy & Eggs",
  "Bakery",
  "Staples",
  "Snacks",
  "Beverages",
  "Household",
  "Other",
];
