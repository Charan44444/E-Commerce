import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import './Cart.css';

const MyOrders = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/orders/mine', { auth: 'user' })
      .then(setOrders)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="cart-page">
      <button className="link-btn" onClick={() => navigate('/home')}>← Back to shop</button>
      <h2>My Orders</h2>

      {error && <p className="error-msg">{error}</p>}
      {!orders && !error && <p>Loading...</p>}
      {orders && orders.length === 0 && <p>You haven't placed any orders yet.</p>}

      {orders && orders.map((order) => (
        <div key={order._id} className="order-card">
          <div className="order-card-head">
            <span>{new Date(order.createdAt).toLocaleString()}</span>
            <span className={`status-badge status-${(order.status || 'Pending').toLowerCase()}`}>
              {order.status || 'Pending'}
            </span>
          </div>
          <ul>
            {order.items.map((i, idx) => (
              <li key={idx}>{i.name} × {i.quantity} — ₹{i.price * i.quantity}</li>
            ))}
          </ul>
          <p className="cart-total">Total: ₹{order.total}</p>
        </div>
      ))}
    </div>
  );
};

export default MyOrders;
