import React, { useEffect, useState } from 'react';
import './Dashboard.css';
import { useNavigate } from 'react-router-dom';
import { api, clearSession, getProfile } from '../../api';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const admin = getProfile('admin');
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api('/api/admins/stats', { auth: 'admin' })
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  const handleLogout = () => {
    clearSession('admin');
    navigate('/admin/login');
  };

  return (
    <div className="dashboard-container">
      <h2 className="dashboard-title">Admin Dashboard</h2>
      {admin?.name && <p className="dashboard-subtitle">Logged in as {admin.name}</p>}

      {stats && (
        <div className="stats-row">
          <div className="stat"><span>{stats.users}</span>Customers</div>
          <div className="stat"><span>{stats.products}</span>Products</div>
          <div className="stat"><span>{stats.orders}</span>Orders</div>
          <div className="stat"><span>{stats.pendingOrders}</span>Pending</div>
          <div className="stat"><span>₹{stats.revenue}</span>Revenue</div>
        </div>
      )}

      <div className="dashboard-grid">
        <button onClick={() => navigate('/admin/users')}>Users</button>
        <button onClick={() => navigate('/admin/orders')}>Orders</button>
        <button onClick={() => navigate('/admin/products')}>Products</button>
        <button onClick={() => navigate('/admin/signup')}>Add Admin</button>
      </div>
      <button className="dashboard-logout" onClick={handleLogout}>Logout</button>
    </div>
  );
};

export default AdminDashboard;
