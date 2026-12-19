import { NavLink, Outlet } from "react-router-dom";
import { MapPin, Package, User } from "lucide-react";
import { useAuth } from "../context/hooks";

export default function AccountLayout() {
  const { user } = useAuth();
  return (
    <div className="container account">
      <aside className="account-nav">
        <div className="account-user">
          <span className="avatar avatar-lg">{user.name.charAt(0).toUpperCase()}</span>
          <div>
            <strong>{user.name}</strong>
            <div className="muted small">{user.email}</div>
          </div>
        </div>
        <nav>
          <NavLink to="/account/orders">
            <Package size={18} /> My orders
          </NavLink>
          <NavLink to="/account/addresses">
            <MapPin size={18} /> Addresses
          </NavLink>
          <NavLink to="/account/profile">
            <User size={18} /> Profile & security
          </NavLink>
        </nav>
      </aside>
      <section className="account-content">
        <Outlet />
      </section>
    </div>
  );
}
