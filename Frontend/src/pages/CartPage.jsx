import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ShoppingCart, Trash2, Truck } from "lucide-react";
import { api } from "../lib/api";
import { deliveryFeeFor, FREE_DELIVERY_MIN, MAX_QTY, plural, price } from "../lib/format";
import { useCart, useUI } from "../context/hooks";
import { Alert, EmptyState, Price, ProductImage } from "../components/ui";
import QtyStepper from "../components/QtyStepper";

export function FreeDeliveryMeter({ subtotal }) {
  const remaining = FREE_DELIVERY_MIN - subtotal;
  const pct = Math.min(100, Math.round((subtotal / FREE_DELIVERY_MIN) * 100));
  return (
    <div className="delivery-meter">
      <div className="delivery-meter-text">
        <Truck size={16} />
        {remaining > 0 ? (
          <span>
            Add <strong>{price(remaining)}</strong> more for free delivery
          </span>
        ) : (
          <span>
            <strong>You get free delivery!</strong>
          </span>
        )}
      </div>
      <div className="meter" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to free delivery">
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function SummaryLines({ subtotal, count }) {
  const fee = deliveryFeeFor(subtotal);
  return (
    <dl className="totals">
      <div>
        <dt>Items ({count})</dt>
        <dd>{price(subtotal)}</dd>
      </div>
      <div>
        <dt>Delivery</dt>
        <dd>{fee ? price(fee) : <span className="text-success">Free</span>}</dd>
      </div>
      <div className="grand">
        <dt>Total</dt>
        <dd>{price(subtotal + fee)}</dd>
      </div>
    </dl>
  );
}

export default function CartPage() {
  const { items, count, subtotal, setQty, remove, clear, sync } = useCart();
  const { confirm } = useUI();
  const navigate = useNavigate();
  const [notices, setNotices] = useState([]);

  // Refresh prices and stock from the server when the cart is opened.
  const ids = items.map((i) => i.productId).join(",");
  useEffect(() => {
    if (!ids) return;
    api(`/api/products?ids=${ids}`)
      .then((d) => setNotices(sync(d.items)))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on first open
  }, []);

  if (items.length === 0) {
    return (
      <div className="container section">
        {notices.length > 0 && <Alert tone="warning">{notices.join(". ")}.</Alert>}
        <EmptyState icon={ShoppingCart} title="Your cart is empty" action={<Link to="/shop" className="btn btn-primary">Start shopping</Link>}>
          Add fruits, vegetables and essentials to get started.
        </EmptyState>
      </div>
    );
  }

  const clearCart = async () => {
    if (await confirm({ title: "Empty your cart?", message: "All items will be removed.", confirmLabel: "Empty cart", danger: true })) clear();
  };

  return (
    <div className="container section">
      <div className="page-head">
        <h1>Your cart</h1>
        <span className="muted">{plural(count, "item")}</span>
      </div>
      {notices.length > 0 && (
        <Alert tone="warning">
          Your cart was updated: {notices.join(". ")}.
        </Alert>
      )}

      <div className="cart-layout">
        <div className="card">
          <ul className="cart-list">
            {items.map((item) => (
              <li key={item.productId}>
                <Link to={`/product/${item.slug || item.productId}`}>
                  <ProductImage product={item} className="thumb-lg" />
                </Link>
                <div className="cart-item-info">
                  <Link to={`/product/${item.slug || item.productId}`} className="cart-item-name">
                    {item.name}
                  </Link>
                  {item.unit && <span className="muted small">{item.unit}</span>}
                  <Price value={item.price} mrp={item.mrp} size="sm" />
                </div>
                <QtyStepper value={item.quantity} max={Math.min(MAX_QTY, item.stock ?? MAX_QTY)} onChange={(q) => setQty(item.productId, q)} name={item.name} />
                <strong className="cart-line-total">{price(item.price * item.quantity)}</strong>
                <button className="icon-btn" onClick={() => remove(item.productId)} aria-label={`Remove ${item.name}`}>
                  <Trash2 size={18} />
                </button>
              </li>
            ))}
          </ul>
          <div className="card-foot">
            <Link to="/shop" className="link-btn">
              ← Continue shopping
            </Link>
            <button className="link-btn danger" onClick={clearCart}>
              Empty cart
            </button>
          </div>
        </div>

        <aside className="card summary-card">
          <h2>Order summary</h2>
          <FreeDeliveryMeter subtotal={subtotal} />
          <SummaryLines subtotal={subtotal} count={count} />
          <button className="btn btn-primary btn-lg btn-block" onClick={() => navigate("/checkout")}>
            Proceed to checkout <ArrowRight size={18} />
          </button>
          <p className="muted small center">Cash on delivery · Cancel any time before dispatch</p>
        </aside>
      </div>
    </div>
  );
}
