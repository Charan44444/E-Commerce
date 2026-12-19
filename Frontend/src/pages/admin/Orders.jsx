import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ChevronRight, Package, PackageCheck, Search, Truck, CircleCheck } from "lucide-react";
import { api, qs } from "../../lib/api";
import { dateTime, plural, price } from "../../lib/format";
import { Alert, EmptyState, Pagination, Spinner, StatusBadge } from "../../components/ui";
import { useUI } from "../../context/hooks";

const TABS = ["", "Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];

// The one-click forward step shown in each row. (Cancelling needs a
// confirmation, so it stays on the order's own page.)
const QUICK_ACTION = {
  Pending: { to: "Confirmed", label: "Confirm", Icon: CircleCheck },
  Confirmed: { to: "Shipped", label: "Ship", Icon: Truck },
  Shipped: { to: "Delivered", label: "Deliver", Icon: PackageCheck },
};

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
  const q = params.get("q") || "";
  const page = Number(params.get("page")) || 1;
  const [search, setSearch] = useState(q);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const navigate = useNavigate();
  const { toast } = useUI();

  const advance = async (order) => {
    const action = QUICK_ACTION[order.status];
    setBusy(order._id);
    try {
      const d = await api(`/api/orders/${order._id}/status`, { method: "PATCH", body: { status: action.to } });
      setResult((r) => ({ ...r, items: r.items.map((o) => (o._id === order._id ? { ...o, ...d.order } : o)) }));
      toast(`${order.orderNumber} marked as ${action.to.toLowerCase()}`);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy("");
    }
  };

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
          {result && <span className="muted">{plural(result.total, "order")}</span>}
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
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((o) => (
                <tr key={o._id} onClick={(e) => !e.target.closest("a, button") && navigate(`/admin/orders/${o._id}`)}>
                  <td className="nowrap">
                    <Link to={`/admin/orders/${o._id}`} className="row-link">
                      {o.orderNumber}
                    </Link>
                  </td>
                  <td className="muted nowrap">{dateTime(o.createdAt)}</td>
                  <td>
                    {o.customer?.name || "Guest"}
                    {o.customer?.email && <div className="muted small">{o.customer.email}</div>}
                  </td>
                  <td className="num">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                  <td className="num">{price(o.total)}</td>
                  <td>
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="num">
                    <div className="row-actions">
                      {QUICK_ACTION[o.status] && (() => {
                        const { label, Icon } = QUICK_ACTION[o.status];
                        return (
                          <button type="button" className="btn btn-sm btn-primary" disabled={busy === o._id} onClick={() => advance(o)} aria-label={`${label} order ${o.orderNumber}`}>
                            {busy === o._id ? <Spinner size={14} /> : <Icon size={15} />} {label}
                          </button>
                        );
                      })()}
                      <Link to={`/admin/orders/${o._id}`} className="btn btn-sm btn-ghost" aria-label={`View order ${o.orderNumber}`}>
                        View <ChevronRight size={15} />
                      </Link>
                    </div>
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
