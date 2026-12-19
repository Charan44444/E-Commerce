import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { useCart, useUI } from "../context/hooks";
import { MAX_QTY } from "../lib/format";
import { Price, ProductImage } from "./ui";
import QtyStepper from "./QtyStepper";

export default function ProductCard({ product }) {
  const { add, setQty, quantityOf } = useCart();
  const { toast } = useUI();
  const inCart = quantityOf(product._id);
  const max = Math.min(MAX_QTY, product.stock);
  const href = `/product/${product.slug || product._id}`;

  return (
    <article className="product-card">
      <Link to={href} className="product-card-media">
        <ProductImage product={product} />
        {product.discountPercent > 0 && <span className="ribbon">{product.discountPercent}% OFF</span>}
      </Link>
      <div className="product-card-body">
        <span className="product-card-unit">{product.unit || "\u00a0"}</span>
        <Link to={href} className="product-card-name">
          {product.name}
        </Link>
        {product.stock > 0 && product.stock <= 5 && <span className="low-stock">Only {product.stock} left</span>}
        <div className="product-card-foot">
          <Price value={product.price} mrp={product.mrp} size="sm" />
          {product.stock <= 0 ? (
            <span className="out-of-stock">Out of stock</span>
          ) : inCart > 0 ? (
            <QtyStepper value={inCart} max={max} onChange={(q) => setQty(product._id, q)} size="sm" name={product.name} />
          ) : (
            <button
              className="btn btn-outline btn-sm"
              onClick={() => {
                add(product, 1);
                toast(`${product.name} added to cart`);
              }}
            >
              <Plus size={15} /> Add
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export const ProductGrid = ({ products }) => (
  <div className="product-grid">
    {products.map((p) => (
      <ProductCard key={p._id} product={p} />
    ))}
  </div>
);

export const ProductGridSkeleton = ({ count = 8 }) => (
  <div className="product-grid" aria-hidden>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="product-card skeleton-card">
        <div className="skeleton skeleton-media" />
        <div className="product-card-body">
          <div className="skeleton skeleton-line short" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line half" />
        </div>
      </div>
    ))}
  </div>
);
