// Small building blocks used across the app.
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  CircleCheck,
  CircleX,
  PackageCheck,
  Truck,
  Loader2,
} from "lucide-react";
import { categoryStyle } from "../lib/categories";
import { imageUrl } from "../lib/api";
import { price as formatPrice } from "../lib/format";

export const Spinner = ({ size = 20, label = "Loading" }) => (
  <Loader2 className="spin" size={size} aria-label={label} />
);

export const PageLoader = () => (
  <div className="page-loader">
    <Spinner size={28} />
  </div>
);

export const EmptyState = ({ icon: Icon, title, children, action }) => (
  <div className="empty-state">
    {Icon && (
      <div className="empty-icon">
        <Icon size={28} />
      </div>
    )}
    <h3>{title}</h3>
    {children && <p className="muted">{children}</p>}
    {action}
  </div>
);

// Product photo, or a tinted tile with the category's icon when there is none.
export const ProductImage = ({ product, className = "" }) => {
  const src = imageUrl(product?.image);
  if (src) {
    return <img className={`product-image ${className}`} src={src} alt={product.name} loading="lazy" />;
  }
  const { Icon, bg, fg } = categoryStyle(product?.category);
  return (
    <div className={`product-image placeholder ${className}`} style={{ background: bg, color: fg }} aria-hidden>
      <Icon strokeWidth={1.5} />
    </div>
  );
};

export const Price = ({ value, mrp, size = "md" }) => (
  <span className={`price price-${size}`}>
    <strong>{formatPrice(value)}</strong>
    {mrp > value && (
      <>
        <s className="mrp">{formatPrice(mrp)}</s>
        <span className="discount">{Math.round(((mrp - value) / mrp) * 100)}% off</span>
      </>
    )}
  </span>
);

// Status always shows an icon and a word, never colour alone.
const STATUS = {
  Pending: { Icon: Clock, tone: "amber" },
  Confirmed: { Icon: CircleCheck, tone: "blue" },
  Shipped: { Icon: Truck, tone: "violet" },
  Delivered: { Icon: PackageCheck, tone: "green" },
  Cancelled: { Icon: CircleX, tone: "red" },
};

export const StatusBadge = ({ status }) => {
  const { Icon, tone } = STATUS[status] || STATUS.Pending;
  return (
    <span className={`badge badge-${tone}`}>
      <Icon size={14} aria-hidden />
      {status || "Pending"}
    </span>
  );
};

export const Pagination = ({ page, pages, onChange }) => {
  if (pages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft size={16} /> Previous
      </button>
      <span className="muted">
        Page {page} of {pages}
      </span>
      <button className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next <ChevronRight size={16} />
      </button>
    </nav>
  );
};

export const Breadcrumbs = ({ items }) => (
  <nav className="breadcrumbs" aria-label="Breadcrumb">
    {items.map((item, i) => (
      <span key={i}>
        {item.to ? <Link to={item.to}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
        {i < items.length - 1 && <ChevronRight size={14} aria-hidden />}
      </span>
    ))}
  </nav>
);

export const Field = ({ label, hint, error, children, className = "" }) => (
  <label className={`field ${className}`}>
    <span className="field-label">{label}</span>
    {children}
    {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
  </label>
);

export const Alert = ({ tone = "error", children }) => (
  <div className={`alert alert-${tone}`} role={tone === "error" ? "alert" : "status"}>
    {children}
  </div>
);
