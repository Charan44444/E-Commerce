import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { api } from "../../lib/api";
import { useUI } from "../../context/hooks";
import { dateTime } from "../../lib/format";
import { Alert, EmptyState, PageLoader, Spinner, StatusBadge } from "../../components/ui";
import { AddressBlock, OrderItems, OrderProgress, OrderTotals } from "../../components/OrderParts";

const ACTION_LABELS = {
  Confirmed: "Confirm order",
  Shipped: "Mark as shipped",
  Delivered: "Mark as delivered",
  Cancelled: "Cancel order",
};

export default function AdminOrderDetail() {
  const { id } = useParams();
  const { toast, confirm } = useUI();
  const [order, setOrder] = useState(null);
  const [next, setNext] = useState([]);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState("");

  useEffect(() => {
    api(`/api/orders/${id}`)
      .then((d) => {
        setOrder(d.order);
        setNext(d.nextStatuses);
      })
      .catch(setError);
  }, [id]);

  if (error) {
    return (
      <EmptyState title="Order not found" action={<Link to="/admin/orders" className="btn btn-primary">Back to orders</Link>}>
        {error.message}
      </EmptyState>
    );
  }
  if (!order) return <PageLoader />;

  const changeStatus = async (status) => {
    if (status === "Cancelled") {
      const ok = await confirm({
        title: "Cancel this order?",
        message: "Stock will be returned and the customer will see the order as cancelled.",
        confirmLabel: "Cancel order",
        cancelLabel: "Keep order",
        danger: true,
      });
      if (!ok) return;
    }
    setBusy(status);
    try {
      const d = await api(`/api/orders/${order._id}/status`, { method: "PATCH", body: { status } });
      setOrder(d.order);
      setNext(d.nextStatuses);
      toast(`Order marked as ${status.toLowerCase()}`);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <Link to="/admin/orders" className="back-link">
        <ArrowLeft size={16} /> All orders
      </Link>
      <div className="page-head">
        <div>
          <h1>Order {order.orderNumber}</h1>
          <span className="muted small">Placed {dateTime(order.createdAt)}</span>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {next.length > 0 ? (
        <div className="card status-actions">
          <span className="muted">Next step:</span>
          {next.map((s) => (
            <button key={s} className={`btn ${s === "Cancelled" ? "btn-danger-ghost" : "btn-primary"}`} onClick={() => changeStatus(s)} disabled={!!busy}>
              {busy === s && <Spinner size={16} />} {ACTION_LABELS[s]}
            </button>
          ))}
        </div>
      ) : (
        <Alert tone="info">This order is {order.status.toLowerCase()} and needs no further action.</Alert>
      )}

      <div className="card">
        <OrderProgress order={order} />
      </div>

      <div className="detail-grid">
        <div className="card">
          <h2 className="card-title">Items</h2>
          <OrderItems items={order.items} linkProducts={false} />
        </div>
        <div className="stack">
          <div className="card">
            <h2 className="card-title">Customer</h2>
            <div className="address-block">
              <strong>{order.customer?.name || "Guest"}</strong>
              {order.customer?.email && (
                <a href={`mailto:${order.customer.email}`}>
                  <Mail size={14} /> {order.customer.email}
                </a>
              )}
              {order.customer?.phone && (
                <a href={`tel:${order.customer.phone}`}>
                  <Phone size={14} /> {order.customer.phone}
                </a>
              )}
            </div>
          </div>
          <div className="card">
            <h2 className="card-title">Deliver to</h2>
            <AddressBlock address={order.shippingAddress} />
          </div>
          <div className="card">
            <h2 className="card-title">Payment</h2>
            <OrderTotals order={order} />
          </div>
        </div>
      </div>
    </>
  );
}
