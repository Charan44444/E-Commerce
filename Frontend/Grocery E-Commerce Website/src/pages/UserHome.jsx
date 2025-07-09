import React, { useEffect, useState, useContext } from "react";
import "./UserHome.css";
import logo from "../assets/logo.png";
import { useNavigate } from "react-router-dom";
import { CartContext } from "../context/CartContext";

const UserHome = () => {
  const [products, setProducts] = useState([]);
  const [quantities, setQuantities] = useState({});
  const { addToCart } = useContext(CartContext);
  const navigate = useNavigate();

  useEffect(() => {
    fetch("http://localhost:5000/api/products")
      .then((res) => res.json())
      .then((data) => setProducts(data))
      .catch((err) => console.error("Failed to load products:", err));
  }, []);

  const handleQuantityChange = (productId, value) => {
    setQuantities({
      ...quantities,
      [productId]: value,
    });
  };

  const handleAddToCart = (product) => {
    const qty = parseInt(quantities[product._id] || 1);
    addToCart(product, qty);
    alert(`${qty} x ${product.name} added to cart`);
  };

  const grouped = products.reduce((acc, product) => {
    if (!acc[product.category]) acc[product.category] = [];
    acc[product.category].push(product);
    return acc;
  }, {});

  return (
    <div className="user-home">
      <header className="header">
        <div className="left">
          <img src={logo} alt="Charan Logo" className="logo" />
          <span className="brand-name">Charan</span>
        </div>
        <div className="center">
          <input type="text" placeholder="Search products..." className="search-bar" />
        </div>
        <div className="right">
          <button className="cart-btn" onClick={() => navigate("/cart")}>🛒 Cart</button>
        </div>
      </header>

      <div className="products-container">
        {Object.entries(grouped).map(([category, items]) => (
          <div key={category} className="category">
            <h2>{category}</h2>
            <div className="product-list">
              {items.map((p) => (
                <div className="product-card" key={p._id}>
                  <img src={p.image} alt={p.name} />
                  <h3>{p.name}</h3>
                  <p>{p.description}</p>
                  <p>₹{p.price}</p>
                  <input
                    type="number"
                    min="1"
                    value={quantities[p._id] || 1}
                    onChange={(e) => handleQuantityChange(p._id, e.target.value)}
                  />
                  <button onClick={() => handleAddToCart(p)}>Add to Cart</button>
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
