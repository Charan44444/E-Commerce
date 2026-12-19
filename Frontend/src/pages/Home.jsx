import React from "react";
import { useNavigate } from "react-router-dom";
import { ShoppingCart, Leaf, Truck, Star } from "lucide-react";
import "./Home.css";

const Home = () => {
  const navigate = useNavigate();

  return (
    <div className="home-container">
      <header className="hero-section">
        <h1>Welcome to Grocery Mart 🛒</h1>
        <p>Fresh vegetables, fruits, and daily essentials delivered to your doorstep.</p>
        <button className="shop-now-btn" onClick={() => navigate("/login")}>
          Shop Now
        </button>
      </header>

      <section className="features">
        <div className="feature">
          <Leaf size={40} />
          <h3>Fresh & Organic</h3>
          <p>We deliver only the best quality farm products.</p>
        </div>
        <div className="feature">
          <Truck size={40} />
          <h3>Fast Delivery</h3>
          <p>Get your groceries delivered within hours.</p>
        </div>
        <div className="feature">
          <Star size={40} />
          <h3>Top Rated</h3>
          <p>Thousands of happy customers trust Grocery Mart.</p>
        </div>
      </section>
    </div>
  );
};

export default Home;
