import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api";
import "./AdminOrders.css";

const STATUSES = ["Pending", "Shipped", "Delivered", "Cancelled"];

const AdminOrders = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    try {
      setOrders(await api("/api/orders", { auth: "admin" }));
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this order?")) return;
    try {
      await api(`/api/orders/${id}`, { method: "DELETE", auth: "admin" });
    } catch (err) {
      setError(err.message);
    }
    fetchOrders();
  };

  const handleStatusChange = async (id, status) => {
    try {
      const updated = await api(`/api/orders/${id}/status`, { method: "PATCH", auth: "admin", body: { status } });
      setOrders((prev) => prev.map((o) => (o._id === id ? updated : o)));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  return (
    <div className="admin-orders">
      <button onClick={() => navigate("/admin/dashboard")}>← Dashboard</button>
      <h2>Orders</h2>
      {error && <p className="admin-error">{error}</p>}
      {loading ? (
        <p>Loading...</p>
      ) : orders.length === 0 ? (
        <p>No orders yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>User</th>
              <th>Items</th>
              <th>Total</th>
              <th>Status</th>
              <th>Clear</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order._id}>
                <td>{order.createdAt ? new Date(order.createdAt).toLocaleString() : "—"}</td>
                <td>
                  {order.user}
                  {order.userEmail && <div className="order-email">{order.userEmail}</div>}
                </td>
                <td>
                  {order.items.map((item, idx) => (
                    <div key={idx}>
                      {item.name} x {item.quantity} - ₹{item.price * item.quantity}
                    </div>
                  ))}
                </td>
                <td>₹{order.total}</td>
                <td>
                  <select
                    value={order.status || "Pending"}
                    onChange={(e) => handleStatusChange(order._id, e.target.value)}
                  >
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
                <td>
                  <button onClick={() => handleDelete(order._id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default AdminOrders;
