// Shop rules: keep in sync with Backend/config.js
export const FREE_DELIVERY_MIN = 499;
export const DELIVERY_FEE = 40;
export const MAX_QTY = 50;
export const deliveryFeeFor = (subtotal) => (subtotal === 0 || subtotal >= FREE_DELIVERY_MIN ? 0 : DELIVERY_FEE);

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 });
export const price = (n) => inr.format(Number(n) || 0);

// 1284 -> "1,284", 12900 -> "12.9K", 4200000 -> "42L"
const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
export const compactNumber = (n) => (Math.abs(n) < 10000 ? new Intl.NumberFormat("en-IN").format(n) : compact.format(n));
export const compactPrice = (n) => `₹${compactNumber(Math.round(n))}`;

export const date = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const dateTime = (d) =>
  new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;
