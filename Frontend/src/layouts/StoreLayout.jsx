import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Search,
  ShoppingBasket,
  ShoppingCart,
  Truck,
  User,
} from "lucide-react";
import { useAuth, useCart, useUI } from "../context/hooks";
import { api } from "../lib/api";
import { FREE_DELIVERY_MIN, price } from "../lib/format";

export const Logo = ({ to = "/" }) => (
  <Link to={to} className="logo" aria-label="Grocery Mart home">
    <span className="logo-mark">
      <ShoppingBasket size={20} strokeWidth={2.25} />
    </span>
    <span className="logo-text">
      Grocery<span>Mart</span>
    </span>
  </Link>
);

function SearchBox() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const location = useLocation();
  const [q, setQ] = useState(location.pathname === "/shop" ? params.get("q") || "" : "");

  useEffect(() => {
    if (location.pathname === "/shop") setQ(params.get("q") || "");
  }, [location.pathname, params]);

  const submit = (e) => {
    e.preventDefault();
    navigate(`/shop${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  };

  return (
    <form className="search" onSubmit={submit} role="search">
      <Search size={18} aria-hidden />
      <input
        type="search"
        placeholder="Search for fruits, vegetables, milk…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search products"
      />
    </form>
  );
}

function AccountMenu() {
  const { user, logout } = useAuth();
  const { toast } = useUI();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  if (!user) {
    return (
      <Link to="/login" className="header-action">
        <User size={20} />
        <span>Login</span>
      </Link>
    );
  }

  const handleLogout = async () => {
    await logout();
    toast("You have been logged out", "info");
    navigate("/");
  };

  return (
    <div className="menu" ref={ref}>
      <button className="header-action" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu">
        <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
        <span className="hide-sm">{user.name.split(" ")[0]}</span>
        <ChevronDown size={16} className="hide-sm" />
      </button>
      {open && (
        <div className="menu-panel" role="menu">
          <div className="menu-head">
            <strong>{user.name}</strong>
            <span className="muted small">{user.email}</span>
          </div>
          {user.role === "admin" && (
            <Link to="/admin" role="menuitem">
              <LayoutDashboard size={16} /> Admin panel
            </Link>
          )}
          <Link to="/account/orders" role="menuitem">
            <Package size={16} /> My orders
          </Link>
          <Link to="/account/addresses" role="menuitem">
            <MapPin size={16} /> Addresses
          </Link>
          <Link to="/account/profile" role="menuitem">
            <User size={16} /> Profile & security
          </Link>
          <button onClick={handleLogout} role="menuitem">
            <LogOut size={16} /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

function CategoryNav() {
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    api("/api/products/categories")
      .then((d) => setCategories(d.categories))
      .catch(() => {});
  }, []);
  const [params] = useSearchParams();
  const location = useLocation();
  const current = location.pathname === "/shop" ? params.get("category") : null;

  if (!categories.length) return null;
  return (
    <nav className="category-nav" aria-label="Categories">
      <div className="container">
        <NavLink to="/shop" end className={() => (location.pathname === "/shop" && !current ? "active" : "")}>
          All products
        </NavLink>
        {categories.map((c) => (
          <Link key={c.name} to={`/shop?category=${encodeURIComponent(c.name)}`} className={current === c.name ? "active" : ""}>
            {c.name}
          </Link>
        ))}
      </div>
    </nav>
  );
}

function Header() {
  const { count, subtotal } = useCart();
  return (
    <header className="site-header">
      <div className="promo-bar">
        <Truck size={15} aria-hidden /> Free delivery on orders above {price(FREE_DELIVERY_MIN)}
      </div>
      <div className="container header-main">
        <Logo />
        <SearchBox />
        <div className="header-actions">
          <AccountMenu />
          <Link to="/cart" className="header-action cart-action" aria-label={`Cart, ${count} items`}>
            <span className="cart-icon">
              <ShoppingCart size={20} />
              {count > 0 && <span className="cart-count">{count > 99 ? "99+" : count}</span>}
            </span>
            <span className="hide-sm">{count > 0 ? price(subtotal) : "Cart"}</span>
          </Link>
        </div>
      </div>
      <CategoryNav />
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <Logo />
          <p className="muted">Fresh fruits, vegetables, dairy and daily essentials, delivered to your doorstep.</p>
        </div>
        <div>
          <h4>Shop</h4>
          <Link to="/shop">All products</Link>
          <Link to="/shop?category=Fruits">Fruits</Link>
          <Link to="/shop?category=Vegetables">Vegetables</Link>
          <Link to="/shop?category=Dairy%20%26%20Eggs">Dairy & Eggs</Link>
        </div>
        <div>
          <h4>Account</h4>
          <Link to="/account/orders">My orders</Link>
          <Link to="/account/addresses">Addresses</Link>
          <Link to="/account/profile">Profile</Link>
          <Link to="/cart">Cart</Link>
        </div>
        <div>
          <h4>Good to know</h4>
          <span className="muted">Cash on delivery</span>
          <span className="muted">Free delivery above {price(FREE_DELIVERY_MIN)}</span>
          <span className="muted">Cancel any time before dispatch</span>
        </div>
      </div>
      <div className="container footer-bottom muted small">© {new Date().getFullYear()} Grocery Mart. All rights reserved.</div>
    </footer>
  );
}

export default function StoreLayout() {
  const { pathname } = useLocation();
  // Braces matter: newer browsers return a Promise from scrollTo, and an
  // effect must return nothing (or a cleanup function).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="store">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header />
      <main id="main" className="store-main">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
