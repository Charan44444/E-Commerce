import React, { useContext, useState } from "react";
import { CartContext } from "../context/CartContext";
import "./Cart.css";

const Cart = () => {
  const { cartItems, clearCart } = useContext(CartContext);
  const [orderPlaced, setOrderPlaced] = useState(false);

  const totalAmount = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const handlePlaceOrder = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cartItems,
          totalAmount,
        }),
      });

      if (!res.ok) throw new Error("Order failed");

      setOrderPlaced(true);
      clearCart();
    } catch (err) {
      console.error("Order placement error:", err);
    }
  };

  return (
    <div className="cart-container">
      <h2>Your Cart</h2>
      {cartItems.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : (
        <>
          <table className="cart-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {cartItems.map((item, index) => (
                <tr key={index}>
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td>₹{item.price}</td>
                  <td>₹{item.quantity * item.price}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="cart-summary">
            <p>Total: ₹{totalAmount}</p>
            <button className="order-btn" onClick={handlePlaceOrder}>
              Place Order
            </button>
          </div>
        </>
      )}

      {orderPlaced && <p className="success-msg">✅ Order placed successfully!</p>}
    </div>
  );
};

export default Cart;
