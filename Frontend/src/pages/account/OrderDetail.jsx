import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, PartyPopper, RotateCcw } from "lucide-react";
import { api } from "../../lib/api";
import { useCart, useUI } from "../../context/hooks";
import { dateTime } from "../../lib/format";
import { Alert, EmptyState, PageLoader, StatusBadge } from "../../components/ui";
import { AddressBlock, OrderItems, OrderProgress, OrderTotals } from "../../components/OrderParts";

const CANCELLABLE = ["Pending", "Confirmed"];

export default function OrderDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const justPlaced = params.get("placed") === "1";
  const { confirm, toast } = useUI();
  const { add } = useCart();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/api/orders/${id}`)
      .then((d) => setOrder(d.order))
      .catch(setError);
  }, [id]);

  if (error) {
    return (
      <EmptyState title="Order not found" action={<Link to="/account/orders" className="btn btn-primary">Back to my orders</Link>}>
        {error.status === 404 ? "We couldn't find this order in your account." : error.message}
      </EmptyState>
    );
  }
  if (!order) return <PageLoader />;

  const cancel = async () => {
    const ok = await confirm({
      title: "Cancel this order?",
      message: `Order ${order.orderNumber} will be cancelled. This can't be undone.`,
      confirmLabel: "Cancel order",
      cancelLabel: "Keep order",
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      const d = await api(`/api/orders/${order._id}/cancel`, { method: "POST" });
      setOrder(d.order);
      toast("Your order has been cancelled", "info");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  // Put the same products back in the cart (current prices and stock apply).
  const reorder = async () => {
    const ids = order.items.map((i) => i.product).filter(Boolean);
    if (!ids.length) return toast("These products are no longer available", "error");
    const { items } = await api(`/api/products?ids=${ids.join(",")}`);
    const available = items.filter((p) => p.stock > 0);
    available.forEach((p) => add(p, order.items.find((i) => i.product === p._id)?.quantity || 1));
    toast(available.length ? `${available.length} item(s) added to your cart` : "These products are out of stock", available.length ? "success" : "error");
  };

  return (
    <>
      <Link to="/account/orders" className="back-link">
        <ArrowLeft size={16} /> All orders
      </Link>

      {justPlaced && (
        <div className="success-banner">
          <PartyPopper size={28} />
          <div>
            <strong>Thank you! Your order has been placed.</strong>
            <div>We'll keep you updated here as it moves along. Pay on delivery.</div>
          </div>
        </div>
      )}

      <div className="page-head">
        <div>
          <h1>Order {order.orderNumber}</h1>
          <span className="muted small">Placed {dateTime(order.createdAt)}</span>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="card">
        <OrderProgress order={order} />
      </div>

      <div className="detail-grid">
        <div className="card">
          <h2 className="card-title">Items</h2>
          <OrderItems items={order.items} />
        </div>
        <div className="stack">
          <div className="card">
            <h2 className="card-title">Delivery address</h2>
            <AddressBlock address={order.shippingAddress} />
          </div>
          <div className="card">
            <h2 className="card-title">Payment summary</h2>
            <OrderTotals order={order} />
          </div>
          <div className="card actions-card">
            <button className="btn btn-ghost btn-block" onClick={reorder}>
              <RotateCcw size={16} /> Buy these again
            </button>
            {CANCELLABLE.includes(order.status) && (
              <button className="btn btn-danger-ghost btn-block" onClick={cancel} disabled={busy}>
                Cancel order
              </button>
            )}
            {order.status === "Shipped" && <Alert tone="info">Your order is on its way and can no longer be cancelled.</Alert>}
          </div>
        </div>
      </div>
    </>
  );
}
