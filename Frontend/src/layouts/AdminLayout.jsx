import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Boxes, LayoutDashboard, LogOut, Package, Store, Users } from "lucide-react";
import { useAuth } from "../context/hooks";
import { Logo } from "./StoreLayout";

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="admin">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <Logo to="/admin" />
          <span className="admin-tag">Admin</span>
        </div>
        <nav className="admin-nav">
          <NavLink to="/admin" end>
            <LayoutDashboard size={18} /> Dashboard
          </NavLink>
          <NavLink to="/admin/orders">
            <Package size={18} /> Orders
          </NavLink>
          <NavLink to="/admin/products">
            <Boxes size={18} /> Products
          </NavLink>
          <NavLink to="/admin/customers">
            <Users size={18} /> Customers
          </NavLink>
        </nav>
        <div className="admin-sidebar-foot">
          <NavLink to="/">
            <Store size={18} /> View store
          </NavLink>
          <button
            onClick={async () => {
              await logout();
              navigate("/login");
            }}
          >
            <LogOut size={18} /> Log out
          </button>
          <div className="admin-user">
            <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
            <div>
              <strong>{user.name}</strong>
              <div className="small muted">{user.email}</div>
            </div>
          </div>
        </div>
      </aside>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
