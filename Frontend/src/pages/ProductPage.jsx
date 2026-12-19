import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CircleCheck, PackageX, RotateCcw, ShoppingCart, Truck, Wallet, Zap } from "lucide-react";
import { api, qs } from "../lib/api";
import { FREE_DELIVERY_MIN, MAX_QTY, price } from "../lib/format";
import { useCart, useUI } from "../context/hooks";
import { Breadcrumbs, EmptyState, PageLoader, Price, ProductImage } from "../components/ui";
import { ProductGrid } from "../components/ProductCard";
import QtyStepper from "../components/QtyStepper";

export default function ProductPage() {
  const { key } = useParams();
  const navigate = useNavigate();
  const { add, quantityOf } = useCart();
  const { toast } = useUI();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [error, setError] = useState(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setProduct(null);
    setError(null);
    setQty(1);
    api(`/api/products/${encodeURIComponent(key)}`)
      .then((d) => {
        setProduct(d.product);
        document.title = `${d.product.name} · Grocery Mart`;
        return api(`/api/products${qs({ category: d.product.category, limit: 5 })}`).then((r) =>
          setRelated(r.items.filter((p) => p._id !== d.product._id).slice(0, 4))
        );
      })
      .catch((err) => setError(err));
    return () => {
      document.title = "Grocery Mart · Fresh groceries delivered";
    };
  }, [key]);

  if (error) {
    return (
      <div className="container section">
        <EmptyState icon={PackageX} title={error.status === 404 ? "Product not found" : "Couldn't load this product"} action={<Link to="/shop" className="btn btn-primary">Back to shop</Link>}>
          {error.status === 404 ? "It may have been removed or is no longer available." : error.message}
        </EmptyState>
      </div>
    );
  }
  if (!product) return <PageLoader />;

  const inCart = quantityOf(product._id);
  const max = Math.max(0, Math.min(MAX_QTY, product.stock) - inCart);

  const addToCart = (goToCart) => {
    add(product, qty);
    if (goToCart) navigate("/cart");
    else toast(`${qty} × ${product.name} added to cart`);
    setQty(1);
  };

  return (
    <div className="container">
      <Breadcrumbs
        items={[
          { label: "Home", to: "/" },
          { label: product.category, to: `/shop?category=${encodeURIComponent(product.category)}` },
          { label: product.name },
        ]}
      />

      <div className="pdp">
        <div className="pdp-media">
          <ProductImage product={product} />
          {product.discountPercent > 0 && <span className="ribbon ribbon-lg">{product.discountPercent}% OFF</span>}
        </div>

        <div className="pdp-info">
          <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="eyebrow-link">
            {product.category}
          </Link>
          <h1>{product.name}</h1>
          {product.unit && <p className="muted">{product.unit}</p>}

          <div className="pdp-price">
            <Price value={product.price} mrp={product.mrp} size="lg" />
            <span className="muted small">Inclusive of all taxes</span>
          </div>

          {product.stock > 0 ? (
            <p className={`stock-line ${product.stock <= 5 ? "warn" : "ok"}`}>
              <CircleCheck size={16} /> {product.stock <= 5 ? `Hurry, only ${product.stock} left in stock` : "In stock"}
            </p>
          ) : (
            <p className="stock-line out">
              <PackageX size={16} /> Currently out of stock
            </p>
          )}

          {product.stock > 0 && (
            <div className="pdp-buy">
              {max > 0 ? (
                <>
                  <QtyStepper value={qty} max={max} min={1} onChange={setQty} name={product.name} />
                  <button className="btn btn-primary btn-lg" onClick={() => addToCart(false)}>
                    <ShoppingCart size={18} /> Add to cart
                  </button>
                  <button className="btn btn-dark btn-lg" onClick={() => addToCart(true)}>
                    <Zap size={18} /> Buy now
                  </button>
                </>
              ) : (
                <p className="muted">You have the maximum available quantity in your cart.</p>
              )}
              {inCart > 0 && (
                <Link to="/cart" className="in-cart-note">
                  {inCart} in your cart · View cart
                </Link>
              )}
            </div>
          )}

          <ul className="pdp-perks">
            <li>
              <Truck size={18} /> Free delivery on orders above {price(FREE_DELIVERY_MIN)}
            </li>
            <li>
              <Wallet size={18} /> Cash on delivery available
            </li>
            <li>
              <RotateCcw size={18} /> Cancel any time before dispatch
            </li>
          </ul>

          {product.description && (
            <div className="pdp-desc">
              <h2>About this product</h2>
              <p>{product.description}</p>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>More from {product.category}</h2>
          </div>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
