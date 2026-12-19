import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Leaf, ShieldCheck, Truck, Wallet } from "lucide-react";
import { api } from "../lib/api";
import { categoryStyle } from "../lib/categories";
import { FREE_DELIVERY_MIN, plural, price } from "../lib/format";
import { ProductGrid, ProductGridSkeleton } from "../components/ProductCard";
import { EmptyState } from "../components/ui";
import bananaPhoto from "../assets/photos/banana.webp";
import tomatoPhoto from "../assets/photos/tomato.webp";
import milkPhoto from "../assets/photos/milk.webp";
import croissantPhoto from "../assets/photos/croissant.webp";

const HERO_PHOTOS = [bananaPhoto, tomatoPhoto, milkPhoto, croissantPhoto];

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState(null);
  const [fresh, setFresh] = useState(null);

  useEffect(() => {
    api("/api/products/categories").then((d) => setCategories(d.categories)).catch(() => {});
    // Featured products; if none are marked featured, show the newest instead.
    api("/api/products?featured=1&inStock=1&limit=8")
      .then(async (d) => setFeatured(d.items.length ? d.items : (await api("/api/products?limit=8")).items))
      .catch(() => setFeatured([]));
    api("/api/products?sort=newest&inStock=1&limit=4").then((d) => setFresh(d.items)).catch(() => setFresh([]));
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">
              <Leaf size={16} /> Farm-fresh, every day
            </span>
            <h1>Groceries delivered to your door, fresh and fast.</h1>
            <p>
              Fruits, vegetables, dairy and daily essentials at honest prices. Pay cash on delivery. Free delivery on
              orders above {price(FREE_DELIVERY_MIN)}.
            </p>
            <div className="hero-cta">
              <Link to="/shop" className="btn btn-primary btn-lg">
                Start shopping <ArrowRight size={18} />
              </Link>
              <Link to="/shop?sort=price_asc" className="btn btn-ghost btn-lg">
                Browse best prices
              </Link>
            </div>
          </div>
          <div className="hero-art" aria-hidden>
            {HERO_PHOTOS.map((src, i) => (
              <img key={src} className={`hero-tile t${i}`} src={src} alt="" width="200" height="200" />
            ))}
          </div>
        </div>
      </section>

      <section className="container usp-row" aria-label="Why shop with us">
        <div className="usp">
          <Truck />
          <div>
            <strong>Doorstep delivery</strong>
            <span className="muted small">Free above ₹{FREE_DELIVERY_MIN}</span>
          </div>
        </div>
        <div className="usp">
          <Leaf />
          <div>
            <strong>Quality checked</strong>
            <span className="muted small">Fresh produce, carefully picked</span>
          </div>
        </div>
        <div className="usp">
          <Wallet />
          <div>
            <strong>Cash on delivery</strong>
            <span className="muted small">Pay when your order arrives</span>
          </div>
        </div>
        <div className="usp">
          <ShieldCheck />
          <div>
            <strong>Easy cancellation</strong>
            <span className="muted small">Cancel any time before dispatch</span>
          </div>
        </div>
      </section>

      {categories.length > 0 && (
        <section className="container section">
          <div className="section-head">
            <h2>Shop by category</h2>
            <Link to="/shop" className="link-arrow">
              View all <ArrowRight size={16} />
            </Link>
          </div>
          <div className="category-grid">
            {categories.map((c) => {
              const { Icon, bg, fg, photo } = categoryStyle(c.name);
              return (
                <Link key={c.name} to={`/shop?category=${encodeURIComponent(c.name)}`} className="category-tile">
                  {photo ? (
                    <img className="category-icon" src={photo} alt="" loading="lazy" width="64" height="64" />
                  ) : (
                    <span className="category-icon" style={{ background: bg, color: fg }}>
                      <Icon size={28} strokeWidth={1.75} />
                    </span>
                  )}
                  <strong>{c.name}</strong>
                  <span className="muted small">{plural(c.count, "item")}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="container section">
        <div className="section-head">
          <h2>Popular right now</h2>
          <Link to="/shop" className="link-arrow">
            See more <ArrowRight size={16} />
          </Link>
        </div>
        {featured === null ? (
          <ProductGridSkeleton count={8} />
        ) : featured.length ? (
          <ProductGrid products={featured} />
        ) : (
          <EmptyState title="No products yet">Products added in the admin panel will appear here.</EmptyState>
        )}
      </section>

      <section className="container section">
        <div className="promo-banner">
          <div>
            <h2>Free delivery above {price(FREE_DELIVERY_MIN)}</h2>
            <p>Stock up on staples and essentials and we will deliver at no extra cost.</p>
          </div>
          <Link to="/shop?category=Staples" className="btn btn-light btn-lg">
            Shop staples <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {fresh?.length > 0 && (
        <section className="container section">
          <div className="section-head">
            <h2>New arrivals</h2>
            <Link to="/shop?sort=newest" className="link-arrow">
              See more <ArrowRight size={16} />
            </Link>
          </div>
          <ProductGrid products={fresh} />
        </section>
      )}
    </>
  );
}
