import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Package, Search } from "lucide-react";
import { api, qs } from "../../lib/api";
import { dateTime, price } from "../../lib/format";
import { Alert, EmptyState, Pagination, Spinner, StatusBadge } from "../../components/ui";

const TABS = ["", "Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
  const q = params.get("q") || "";
  const page = Number(params.get("page")) || 1;
  const [search, setSearch] = useState(q);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setResult(null);
    api(`/api/orders${qs({ status, q, page })}`)
      .then(setResult)
      .catch((err) => setError(err.message));
  }, [status, q, page]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (search === q) return;
      const next = new URLSearchParams(params);
      if (search) next.set("q", search);
      else next.delete("q");
      next.delete("page");
      setParams(next);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const go = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Orders</h1>
          {result && <span className="muted">{result.total} orders</span>}
        </div>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t || "all"} role="tab" aria-selected={status === t} className={status === t ? "active" : ""} onClick={() => go({ status: t })}>
            {t || "All"}
          </button>
        ))}
      </div>

      <div className="toolbar card">
        <div className="search search-sm">
          <Search size={16} aria-hidden />
          <input type="search" placeholder="Search by order number, customer name or email" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search orders" />
        </div>
      </div>

      {error && <Alert>{error}</Alert>}
      {!result && !error && <Spinner />}
      {result?.items.length === 0 && <EmptyState icon={Package} title="No orders found">{status || q ? "Try another status or search." : "Orders will appear here as customers place them."}</EmptyState>}

      {result?.items.length > 0 && (
        <div className="card table-wrap">
          <table className="table table-click">
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Customer</th>
                <th className="num">Items</th>
                <th className="num">Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((o) => (
                <tr key={o._id}>
                  <td>
                    <Link to={`/admin/orders/${o._id}`} className="row-link">
                      {o.orderNumber}
                    </Link>
                  </td>
                  <td className="muted">{dateTime(o.createdAt)}</td>
                  <td>
                    {o.customer?.name || "Guest"}
                    {o.customer?.email && <div className="muted small">{o.customer.email}</div>}
                  </td>
                  <td className="num">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                  <td className="num">{price(o.total)}</td>
                  <td>
                    <StatusBadge status={o.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {result && <Pagination page={result.page} pages={result.pages} onChange={(p) => go({ page: String(p) })} />}
    </>
  );
}
