import { useState, useEffect } from "react";
import { CartContext } from "./cart";

const loadCart = () => {
  try {
    const stored = JSON.parse(localStorage.getItem("cartItems"));
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(loadCart);

  // sync with localStorage
  useEffect(() => {
    localStorage.setItem("cartItems", JSON.stringify(cartItems));
  }, [cartItems]);

  const addToCart = (product, quantity = 1) => {
    const qty = Math.max(1, Math.floor(Number(quantity)) || 1);
    setCartItems((prev) => {
      const existing = prev.find((item) => item._id === product._id);
      if (existing) {
        return prev.map((item) =>
          item._id === product._id ? { ...item, quantity: item.quantity + qty } : item
        );
      }
      // Keep only what the cart needs: product images can be large data URLs
      // and would quickly fill localStorage.
      const { _id, name, price } = product;
      return [...prev, { _id, name, price, quantity: qty }];
    });
  };

  const updateQuantity = (id, quantity) => {
    const qty = Math.floor(Number(quantity));
    if (!Number.isFinite(qty)) return;
    setCartItems((prev) =>
      qty < 1
        ? prev.filter((item) => item._id !== id)
        : prev.map((item) => (item._id === id ? { ...item, quantity: qty } : item))
    );
  };

  const removeFromCart = (id) => {
    setCartItems((prev) => prev.filter((item) => item._id !== id));
  };

  const clearCart = () => setCartItems([]);

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{ cartItems, cartCount, cartTotal, addToCart, updateQuantity, removeFromCart, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
};
