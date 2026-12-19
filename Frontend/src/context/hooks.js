import { createContext, useContext } from "react";

export const AuthContext = createContext(null);
export const CartContext = createContext(null);
export const UIContext = createContext(null);

// { user, ready, login, register, logout, setUser }
export const useAuth = () => useContext(AuthContext);
// { items, count, subtotal, add, setQty, remove, clear, sync, quantityOf }
export const useCart = () => useContext(CartContext);
// { toast(message, type), confirm({ title, message, confirmLabel, danger }) -> Promise<boolean> }
export const useUI = () => useContext(UIContext);
