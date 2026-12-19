import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, Boxes, IndianRupee, Package, Users } from "lucide-react";
import { api } from "../../lib/api";
import { compactNumber, compactPrice, date, price, plural } from "../../lib/format";
import { Alert, PageLoader, ProductImage, StatusBadge } from "../../components/ui";

const StatTile = ({ icon: Icon, label, value, to }) => (
  <Link to={to} className="stat-tile">
    <span className="stat-icon">
      <Icon size={20} />
    </span>
    <span className="stat-label">{label}</span>
    <span className="stat-value">{value}</span>
  </Link>
);

// Single-series bar chart: one hue, bars anchored to the baseline, recessive
// gridlines, tooltip on hover/focus, and a visually hidden table for screen readers.
function RevenueChart({ days }) {
  const [active, setActive] = useState(null);
  const max = Math.max(...days.map((d) => d.revenue), 1);
  // Round the axis top to a "nice" number.
  const step = 10 ** Math.floor(Math.log10(max));
  const top = Math.ceil(max / step) * step;
  const ticks = [top, top / 2, 0];
  const label = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short" });
  const total = days.reduce((s, d) => s + d.revenue, 0);

  return (
    <div className="card chart-card">
      <div className="card-title-row">
        <div>
          <h2 className="card-title">Revenue, last 7 days</h2>
          <span className="muted small">Excludes cancelled orders</span>
        </div>
        <strong className="chart-total">{price(total)}</strong>
      </div>
      <div className="bar-chart" aria-hidden>
        <div className="bar-axis">
          {ticks.map((t) => (
            <span key={t}>{compactPrice(t)}</span>
          ))}
        </div>
        <div className="bar-plot">
          {ticks.map((t) => (
            <div key={t} className="gridline" style={{ bottom: `${(t / top) * 100}%` }} />
          ))}
          {days.map((d, i) => (
            <div
              key={d.date}
              className="bar-slot"
              tabIndex={0}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              <div className="bar" style={{ height: `${(d.revenue / top) * 100}%` }} />
              {active === i && (
                <div className="chart-tooltip">
                  <strong>{date(d.date)}</strong>
                  <span>{price(d.revenue)}</span>
                  <span className="muted">{plural(d.orders, "order")}</span>
                </div>
              )}
              <span className="bar-label">{label(d.date)}</span>
            </div>
          ))}
        </div>
      </div>
      <table className="sr-only">
        <caption>Revenue for the last 7 days</caption>
        <thead>
          <tr>
            <th>Date</th>
            <th>Revenue</th>
            <th>Orders</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <td>{date(d.date)}</td>
              <td>{price(d.revenue)}</td>
              <td>{d.orders}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/admin/stats").then(setStats).catch((err) => setError(err.message));
  }, []);

  if (error) return <Alert>{error}</Alert>;
  if (!stats) return <PageLoader />;

  const pending = stats.ordersByStatus.Pending;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <span className="muted">Overview of your store</span>
        </div>
      </div>

      {pending > 0 && (
        <Alert tone="warning">
          <strong>{pending}</strong> {pending === 1 ? "order is" : "orders are"} waiting to be confirmed.{" "}
          <Link to="/admin/orders?status=Pending">Review now →</Link>
        </Alert>
      )}

      <div className="stat-grid">
        <StatTile icon={IndianRupee} label="Revenue" value={compactPrice(stats.revenue)} to="/admin/orders" />
        <StatTile icon={Package} label="Orders" value={compactNumber(stats.orders)} to="/admin/orders" />
        <StatTile icon={Users} label="Customers" value={compactNumber(stats.customers)} to="/admin/customers" />
        <StatTile icon={Boxes} label="Products" value={compactNumber(stats.products)} to="/admin/products" />
      </div>

      <div className="dash-grid">
        <RevenueChart days={stats.last7Days} />

        <div className="card">
          <h2 className="card-title">Orders by status</h2>
          <ul className="status-list">
            {Object.entries(stats.ordersByStatus).map(([status, n]) => (
              <li key={status}>
                <Link to={`/admin/orders?status=${status}`}>
                  <StatusBadge status={status} />
                  <strong>{n}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="card span-2-lg">
          <div className="card-title-row">
            <h2 className="card-title">Recent orders</h2>
            <Link to="/admin/orders" className="link-arrow">
              View all <ArrowRight size={16} />
            </Link>
          </div>
          {stats.recentOrders.length === 0 ? (
            <p className="muted">No orders yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentOrders.map((o) => (
                    <tr key={o._id}>
                      <td>
                        <Link to={`/admin/orders/${o._id}`}>{o.orderNumber}</Link>
                      </td>
                      <td>{o.customer?.name}</td>
                      <td className="muted">{date(o.createdAt)}</td>
                      <td>
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="num">{price(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title-row">
            <h2 className="card-title">
              <AlertTriangle size={18} className="text-warning" /> Low stock
            </h2>
            <Link to="/admin/products?lowStock=1" className="link-arrow">
              Manage <ArrowRight size={16} />
            </Link>
          </div>
          {stats.lowStock.length === 0 ? (
            <p className="muted">All products are well stocked.</p>
          ) : (
            <ul className="low-stock-list">
              {stats.lowStock.map((p) => (
                <li key={p._id}>
                  <ProductImage product={p} className="thumb" />
                  <span className="grow">{p.name}</span>
                  <span className={`tag ${p.stock === 0 ? "tag-red" : "tag-amber"}`}>{p.stock === 0 ? "Out of stock" : `${p.stock} left`}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
