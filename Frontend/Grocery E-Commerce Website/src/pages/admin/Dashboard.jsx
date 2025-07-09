import React from 'react';
import './Dashboard.css';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
  const navigate = useNavigate();

  const handleNavigation = (path) => {
    navigate(path);
  };

  return (
    <div className="dashboard-container">
      <h2 className="dashboard-title">Admin Dashboard</h2>
      <div className="dashboard-grid">
        <button onClick={() => handleNavigation('/admin/users')}>Users</button>
        <button onClick={() => handleNavigation('/admin/orders')}>Orders</button>
        <button onClick={() => handleNavigation('/admin/products')}>Products</button>
        <button onClick={() => handleNavigation('/admin/add-admin')}>Add Admin</button>
      </div>
    </div>
  );
};

export default AdminDashboard;
