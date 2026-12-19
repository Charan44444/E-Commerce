import React from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/cart";
import "./Cart.css";

const Cart = () => {
  const { cartItems, cartTotal, updateQuantity, removeFromCart } = useCart();
  const navigate = useNavigate();

  return (
    <div className="cart-page">
      <button className="link-btn" onClick={() => navigate("/home")}>← Continue shopping</button>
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
                <th></th>
              </tr>
            </thead>
            <tbody>
              {cartItems.map((item) => (
                <tr key={item._id}>
                  <td>{item.name}</td>
                  <td>
                    <div className="qty-row center">
                      <button className="qty-btn" onClick={() => updateQuantity(item._id, item.quantity - 1)} aria-label="Decrease">−</button>
                      <input
                        type="number"
                        min="1"
                        className="qty-input"
                        value={item.quantity}
                        onChange={(e) => updateQuantity(item._id, Math.max(1, Number(e.target.value)))}
                      />
                      <button className="qty-btn" onClick={() => updateQuantity(item._id, item.quantity + 1)} aria-label="Increase">+</button>
                    </div>
                  </td>
                  <td>₹{item.price}</td>
                  <td>₹{item.quantity * item.price}</td>
                  <td>
                    <button className="remove-btn" onClick={() => removeFromCart(item._id)}>Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="cart-summary">
            <p className="cart-total">Total: ₹{cartTotal}</p>
            <button className="checkout-btn" onClick={() => navigate("/checkout")}>
              Proceed to Checkout
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default Cart;
