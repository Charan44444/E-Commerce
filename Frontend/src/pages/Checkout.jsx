import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, getProfile } from '../api';
import { useCart } from '../context/cart';
import './Cart.css';

const Checkout = () => {
  const { cartItems, cartTotal, clearCart } = useCart();
  const navigate = useNavigate();
  const user = getProfile('user');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);

  const handlePlaceOrder = async () => {
    setPlacing(true);
    setError('');
    try {
      // Only ids and quantities are sent: the server looks up the real prices.
      const data = await api('/api/orders', {
        method: 'POST',
        auth: 'user',
        body: { items: cartItems.map((i) => ({ productId: i._id, quantity: i.quantity })) },
      });
      setOrder(data.order);
      clearCart();
    } catch (err) {
      setError(err.message);
    } finally {
      setPlacing(false);
    }
  };

  if (order) {
    return (
      <div className="cart-page">
        <h2>Checkout</h2>
        <p className="order-message">✅ Order placed successfully!</p>
        <p>Order ID: <code>{order._id}</code></p>
        <ul>
          {order.items.map((i) => (
            <li key={i.product || i.name}>{i.name} × {i.quantity} — ₹{i.price * i.quantity}</li>
          ))}
        </ul>
        <p className="cart-total">Total (cash on delivery): ₹{order.total}</p>
        <button className="checkout-btn" onClick={() => navigate('/orders')}>View my orders</button>{' '}
        <button className="link-btn" onClick={() => navigate('/home')}>Back to shop</button>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <button className="link-btn" onClick={() => navigate('/cart')}>← Back to cart</button>
      <h2>Checkout</h2>

      {cartItems.length === 0 ? (
        <p>Your cart is empty. <button className="link-btn" onClick={() => navigate('/home')}>Go shopping →</button></p>
      ) : (
        <>
          {user && <p>Ordering as <strong>{user.name}</strong> ({user.email})</p>}
          <table className="cart-table">
            <thead>
              <tr><th>Product</th><th>Qty</th><th>Price</th><th>Total</th></tr>
            </thead>
            <tbody>
              {cartItems.map((item) => (
                <tr key={item._id}>
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td>₹{item.price}</td>
                  <td>₹{item.price * item.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="cart-summary">
            <p className="cart-total">Total: ₹{cartTotal}</p>
            <p className="muted">Payment: cash on delivery</p>
            {error && <p className="error-msg">{error}</p>}
            <button className="checkout-btn" onClick={handlePlaceOrder} disabled={placing}>
              {placing ? 'Placing order...' : 'Place Order'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default Checkout;
