import React, { useEffect, useState } from "react";
import "./UserHome.css";
import logo from "../assets/logo.png";
import { useNavigate, Link } from "react-router-dom";
import { useCart } from "../context/cart";
import { api, clearSession, getProfile } from "../api";

const UserHome = () => {
  const [products, setProducts] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const { addToCart, cartCount, clearCart } = useCart();
  const navigate = useNavigate();
  const user = getProfile("user");

  useEffect(() => {
    api("/api/products")
      .then((data) => setProducts(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleQuantityChange = (productId, value) => {
    setQuantities({
      ...quantities,
      [productId]: value,
    });
  };

  const handleAddToCart = (product) => {
    const qty = Math.max(1, parseInt(quantities[product._id], 10) || 1);
    addToCart(product, qty);
    alert(`${qty} x ${product.name} added to cart`);
  };

  const handleLogout = () => {
    clearSession("user");
    clearCart();
    navigate("/login");
  };

  const term = search.trim().toLowerCase();
  const visible = products.filter(
    (p) =>
      !term ||
      p.name?.toLowerCase().includes(term) ||
      p.description?.toLowerCase().includes(term) ||
      p.category?.toLowerCase().includes(term)
  );

  const grouped = visible.reduce((acc, product) => {
    const category = product.category || "Other Products"; // ✅ Fallback
    if (!acc[category]) acc[category] = [];
    acc[category].push(product);
    return acc;
  }, {});

  return (
    <div className="user-home">
      {/* Navbar */}
      <header className="header">
        <div className="left">
          <img src={logo} alt="Logo" className="logo" />
          <span className="brand-name">Grocery Mart</span>
        </div>
        <div className="center">
          <input
            type="search"
            placeholder="🔍 Search for fresh items..."
            className="search-bar"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="right">
          {user?.name && <span className="greeting">Hi, {user.name}</span>}
          <button className="nav-btn" onClick={() => navigate("/orders")}>
            📦 My Orders
          </button>
          <button className="nav-btn" onClick={() => navigate("/cart")}>
            🛒 Cart{cartCount > 0 ? ` (${cartCount})` : ""}
          </button>
          <button className="nav-btn logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {/* Products */}
      <div className="products-container">
        {loading && <p className="status-msg">Loading products...</p>}
        {error && <p className="status-msg error-text">{error}</p>}
        {!loading && !error && visible.length === 0 && (
          <p className="status-msg">
            {term ? `No products match "${search}".` : "No products yet. Check back soon!"}
          </p>
        )}
        {Object.entries(grouped).map(([category, items]) => (
          <div key={category} className="category">
            <h2 className="category-title">{category}</h2>
            <div className="product-list">
              {items.map((p) => (
                <div className="product-card" key={p._id}>
                  <Link to={`/product/${p._id}`} className="product-link">
                    {p.image && <img src={p.image} alt={p.name} className="product-img" />}
                    <h3>{p.name}</h3>
                  </Link>
                  <p className="desc">{p.description}</p>
                  <p className="price">₹{p.price}</p>

                  {p.inStock === false ? (
                    <p className="out-of-stock">Out of stock</p>
                  ) : (
                    <div className="actions">
                      <input
                        type="number"
                        min="1"
                        value={quantities[p._id] || 1}
                        onChange={(e) =>
                          handleQuantityChange(p._id, e.target.value)
                        }
                        className="quantity"
                      />
                      <button
                        className="add-btn"
                        onClick={() => handleAddToCart(p)}
                      >
                        Add to Cart
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UserHome;
