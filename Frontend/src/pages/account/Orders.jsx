import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Package } from "lucide-react";
import { api } from "../../lib/api";
import { date, plural, price } from "../../lib/format";
import { Alert, EmptyState, Pagination, ProductImage, Spinner, StatusBadge } from "../../components/ui";

export default function Orders() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/api/orders/mine?page=${page}`)
      .then(setResult)
      .catch((err) => setError(err.message));
  }, [page]);

  return (
    <>
      <div className="page-head">
        <h1>My orders</h1>
      </div>
      {error && <Alert>{error}</Alert>}
      {!result && !error && <Spinner />}
      {result?.items.length === 0 && (
        <EmptyState icon={Package} title="No orders yet" action={<Link to="/shop" className="btn btn-primary">Start shopping</Link>}>
          When you place an order it will show up here.
        </EmptyState>
      )}
      <div className="order-list">
        {result?.items.map((o) => (
          <Link key={o._id} to={`/account/orders/${o._id}`} className="order-row card">
            <div className="order-row-thumbs">
              {o.items.slice(0, 3).map((i, idx) => (
                <ProductImage key={idx} product={i} className="thumb" />
              ))}
              {o.items.length > 3 && <span className="more">+{o.items.length - 3}</span>}
            </div>
            <div className="grow">
              <div className="order-row-head">
                <strong>{o.orderNumber}</strong>
                <StatusBadge status={o.status} />
              </div>
              <div className="muted small">
                {date(o.createdAt)} · {plural(o.items.reduce((s, i) => s + i.quantity, 0), "item")}
              </div>
            </div>
            <strong>{price(o.total)}</strong>
            <ChevronRight size={18} className="muted" />
          </Link>
        ))}
      </div>
      {result && <Pagination page={result.page} pages={result.pages} onChange={setPage} />}
    </>
  );
}
