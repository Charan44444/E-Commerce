import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MAX_QTY } from "../lib/format";
import { CartContext } from "./hooks";

const STORAGE_KEY = "gm_cart_v2";

const load = () => {
  try {
    const items = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(items) ? items.filter((i) => i && i.productId && i.quantity > 0) : [];
  } catch {
    return [];
  }
};

// Small copy of a product: enough to show the cart without refetching.
// Large inline (data:) images are left out so localStorage doesn't fill up.
const snapshot = (p) => ({
  productId: p._id,
  slug: p.slug,
  name: p.name,
  price: p.price,
  mrp: p.mrp,
  unit: p.unit,
  category: p.category,
  image: p.image && !p.image.startsWith("data:") ? p.image : "",
  stock: p.stock,
});

const limitFor = (item) => Math.max(0, Math.min(MAX_QTY, item.stock ?? MAX_QTY));

export function CartProvider({ children }) {
  const [items, setItems] = useState(load);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  // Keep several open tabs in step.
  useEffect(() => {
    const onStorage = (e) => e.key === STORAGE_KEY && setItems(load());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const add = useCallback((product, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product._id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product._id ? { ...i, ...snapshot(product), quantity: Math.min(i.quantity + qty, limitFor({ stock: product.stock })) } : i
        );
      }
      return [...prev, { ...snapshot(product), quantity: Math.min(qty, limitFor(product)) }];
    });
  }, []);

  const setQty = useCallback((productId, qty) => {
    setItems((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, quantity: Math.min(Math.floor(qty), limitFor(i)) } : i))
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const remove = useCallback((productId) => setItems((prev) => prev.filter((i) => i.productId !== productId)), []);
  const clear = useCallback(() => setItems([]), []);

  // Update the cart with fresh product data from the server. Returns a list of
  // human-readable changes (price changed, removed, quantity reduced).
  const sync = useCallback((freshProducts) => {
    const byId = Object.fromEntries(freshProducts.map((p) => [p._id, p]));
    const changes = [];
    const next = itemsRef.current.flatMap((item) => {
        const p = byId[item.productId];
        if (!p || p.stock <= 0) {
          changes.push(`${item.name} is no longer available and was removed`);
          return [];
        }
        const fresh = { ...item, ...snapshot(p) };
        if (p.price !== item.price) changes.push(`${p.name} price changed to ₹${p.price}`);
        const max = limitFor(fresh);
        if (fresh.quantity > max) {
          changes.push(`Only ${max} × ${p.name} available; quantity updated`);
          fresh.quantity = max;
        }
        return [fresh];
      });
    itemsRef.current = next;
    setItems(next);
    return changes;
  }, []);

  const value = useMemo(() => {
    const count = items.reduce((s, i) => s + i.quantity, 0);
    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const quantityOf = (id) => items.find((i) => i.productId === id)?.quantity || 0;
    return { items, count, subtotal, add, setQty, remove, clear, sync, quantityOf };
  }, [items, add, setQty, remove, clear, sync]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
