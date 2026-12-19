import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import UserLogin from './pages/UserLogin';
import UserSignup from './pages/UserSignup';
import UserHome from './pages/UserHome';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import MyOrders from './pages/MyOrders';
import AdminOrders from "./pages/admin/AdminOrders";

import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminProducts from './pages/admin/AdminProducts';
import AdminSignup from "./pages/admin/AdminSignup";
import ProtectedRoute from './components/ProtectedRoute';

const asUser = (page) => <ProtectedRoute role="user">{page}</ProtectedRoute>;
const asAdmin = (page) => <ProtectedRoute role="admin">{page}</ProtectedRoute>;

function App() {
  return (
    <Router>
      <Routes>

        {/* 🛒 User Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<UserLogin />} />
        <Route path="/signup" element={<UserSignup />} />
        <Route path="/home" element={asUser(<UserHome />)} />
        <Route path="/product/:id" element={asUser(<ProductDetails />)} />
        <Route path="/cart" element={asUser(<Cart />)} />
        <Route path="/checkout" element={asUser(<Checkout />)} />
        <Route path="/orders" element={asUser(<MyOrders />)} />

        {/* 🛠 Admin Routes */}
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        {/* Open for creating the first admin; the server refuses later sign-ups unless an admin is logged in. */}
        <Route path="/admin/signup" element={<AdminSignup />} />
        <Route path="/admin/dashboard" element={asAdmin(<AdminDashboard />)} />
        <Route path="/admin/users" element={asAdmin(<AdminUsers />)} />
        <Route path="/admin/products" element={asAdmin(<AdminProducts />)} />
        <Route path="/admin/orders" element={asAdmin(<AdminOrders />)} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
