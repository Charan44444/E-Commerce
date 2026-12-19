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

// Icon and tint for each category. Unknown categories fall back to a basket.
const CATEGORY_STYLES = {
  fruits: { Icon: Apple, bg: "#fef2f2", fg: "#dc2626" },
  vegetables: { Icon: Carrot, bg: "#fff7ed", fg: "#ea580c" },
  "dairy & eggs": { Icon: Milk, bg: "#eff6ff", fg: "#2563eb" },
  dairy: { Icon: Milk, bg: "#eff6ff", fg: "#2563eb" },
  bakery: { Icon: Croissant, bg: "#fefce8", fg: "#ca8a04" },
  staples: { Icon: Wheat, bg: "#fffbeb", fg: "#b45309" },
  snacks: { Icon: Cookie, bg: "#fdf4ff", fg: "#c026d3" },
  beverages: { Icon: Coffee, bg: "#f5f3ff", fg: "#7c3aed" },
  household: { Icon: SprayCan, bg: "#ecfeff", fg: "#0891b2" },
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
