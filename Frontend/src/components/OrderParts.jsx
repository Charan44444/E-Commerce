// Pieces shared by the customer and admin order pages.
import { Link } from "react-router-dom";
import { Check, CircleX } from "lucide-react";
import { dateTime, price } from "../lib/format";
import { ProductImage } from "./ui";

const FLOW = ["Pending", "Confirmed", "Shipped", "Delivered"];
const LABELS = { Pending: "Order placed", Confirmed: "Confirmed", Shipped: "Shipped", Delivered: "Delivered" };

// Horizontal progress tracker: Placed → Confirmed → Shipped → Delivered.
export function OrderProgress({ order }) {
  const when = Object.fromEntries((order.statusHistory || []).map((h) => [h.status, h.at]));
  if (order.status === "Cancelled") {
    return (
      <div className="order-cancelled">
        <CircleX size={20} />
        <div>
          <strong>Order cancelled</strong>
          {when.Cancelled && <div className="muted small">{dateTime(when.Cancelled)}</div>}
        </div>
      </div>
    );
  }
  const reached = FLOW.indexOf(order.status);
  return (
    <ol className="progress-track">
      {FLOW.map((s, i) => (
        <li key={s} className={i <= reached ? "done" : ""} aria-current={i === reached ? "step" : undefined}>
          <span className="dot">{i <= reached && <Check size={14} />}</span>
          <span className="label">{LABELS[s]}</span>
          <span className="when">{when[s] ? dateTime(when[s]) : i === 0 ? dateTime(order.createdAt) : ""}</span>
        </li>
      ))}
    </ol>
  );
}

export function OrderItems({ items, linkProducts = true }) {
  return (
    <ul className="order-items">
      {items.map((item, i) => (
        <li key={i}>
          <ProductImage product={item} className="thumb" />
          <div className="grow">
            {linkProducts && item.product ? <Link to={`/product/${item.product}`}>{item.name}</Link> : <span>{item.name}</span>}
            <div className="muted small">
              {item.unit && `${item.unit} · `}
              {price(item.price)} × {item.quantity}
            </div>
          </div>
          <strong>{price(item.price * item.quantity)}</strong>
        </li>
      ))}
    </ul>
  );
}

export function OrderTotals({ order }) {
  return (
    <dl className="totals">
      <div>
        <dt>Subtotal</dt>
        <dd>{price(order.subtotal ?? order.total)}</dd>
      </div>
      <div>
        <dt>Delivery</dt>
        <dd>{order.deliveryFee ? price(order.deliveryFee) : "Free"}</dd>
      </div>
      <div className="grand">
        <dt>Total</dt>
        <dd>{price(order.total)}</dd>
      </div>
      <div>
        <dt>Payment</dt>
        <dd>
          Cash on delivery · <span className={order.paymentStatus === "Paid" ? "text-success" : "muted"}>{order.paymentStatus || "Pending"}</span>
        </dd>
      </div>
    </dl>
  );
}

export function AddressBlock({ address }) {
  if (!address?.line1) return <p className="muted">No address recorded</p>;
  return (
    <address className="address-block">
      <strong>{address.fullName}</strong>
      <span>{address.line1}</span>
      {address.line2 && <span>{address.line2}</span>}
      <span>
        {address.city}, {address.state} {address.pincode}
      </span>
      <span className="muted">Phone: {address.phone}</span>
    </address>
  );
}
