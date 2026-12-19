import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { CreditCard, Lock, MapPin, Plus, Wallet } from "lucide-react";
import { api } from "../lib/api";
import { useAuth, useCart, useUI } from "../context/hooks";
import AddressForm from "../components/AddressForm";
import { Alert, PageLoader, ProductImage, Spinner } from "../components/ui";
import { FreeDeliveryMeter, SummaryLines } from "./CartPage";
import { deliveryFeeFor, price } from "../lib/format";

export default function CheckoutPage() {
  const { user, setUser } = useAuth();
  const { items, count, subtotal, clear, sync } = useCart();
  const { toast } = useUI();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState(null);
  const [addressId, setAddressId] = useState("");
  const [adding, setAdding] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/account/addresses")
      .then((d) => {
        setAddresses(d.addresses);
        setAddressId((d.addresses.find((a) => a.isDefault) || d.addresses[0])?._id || "");
        setAdding(d.addresses.length === 0);
      })
      .catch((err) => setError(err.message));
  }, []);

  if (items.length === 0 && !placing) return <Navigate to="/cart" replace />;
  if (!addresses && !error) return <PageLoader />;

  const saveAddress = async (form) => {
    const d = await api("/api/account/addresses", { method: "POST", body: form });
    setAddresses(d.addresses);
    setAddressId(d.address._id);
    setUser({ ...user, addresses: d.addresses });
    setAdding(false);
    toast("Address saved");
  };

  const placeOrder = async () => {
    setError("");
    setPlacing(true);
    try {
      const d = await api("/api/orders", {
        method: "POST",
        body: { addressId, items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })) },
      });
      clear();
      navigate(`/account/orders/${d.order._id}?placed=1`, { replace: true });
    } catch (err) {
      setError(err.message);
      setPlacing(false);
      // Stock or availability changed: refresh the cart so the customer sees it.
      if (err.status === 409) {
        api(`/api/products?ids=${items.map((i) => i.productId).join(",")}`).then((r) => sync(r.items)).catch(() => {});
      }
    }
  };

  return (
    <div className="container section">
      <div className="page-head">
        <h1>Checkout</h1>
        <span className="muted small">
          <Lock size={14} /> Secure checkout
        </span>
      </div>

      <div className="cart-layout">
        <div className="checkout-steps">
          <section className="card">
            <h2 className="step-title">
              <span className="step-num">1</span> Delivery address
            </h2>
            {addresses?.length > 0 && !adding && (
              <div className="address-options" role="radiogroup" aria-label="Delivery address">
                {addresses.map((a) => (
                  <label key={a._id} className={`address-option ${addressId === a._id ? "selected" : ""}`}>
                    <input type="radio" name="address" checked={addressId === a._id} onChange={() => setAddressId(a._id)} />
                    <div>
                      <div className="address-option-head">
                        <strong>{a.fullName}</strong>
                        <span className="tag">{a.label}</span>
                        {a.isDefault && <span className="tag tag-green">Default</span>}
                      </div>
                      <div className="muted small">
                        {a.line1}
                        {a.line2 && `, ${a.line2}`}, {a.city}, {a.state} {a.pincode}
                      </div>
                      <div className="muted small">Phone: {a.phone}</div>
                    </div>
                  </label>
                ))}
                <button className="btn btn-ghost" onClick={() => setAdding(true)}>
                  <Plus size={16} /> Add a new address
                </button>
              </div>
            )}
            {adding && (
              <AddressForm
                defaults={{ fullName: user.name, phone: user.phone, isDefault: !addresses?.length }}
                onSubmit={saveAddress}
                onCancel={addresses?.length ? () => setAdding(false) : undefined}
                submitLabel="Save and deliver here"
              />
            )}
          </section>

          <section className="card">
            <h2 className="step-title">
              <span className="step-num">2</span> Payment method
            </h2>
            <label className="address-option selected">
              <input type="radio" name="payment" checked readOnly />
              <div>
                <strong>
                  <Wallet size={16} /> Cash on delivery
                </strong>
                <div className="muted small">Pay when your order arrives.</div>
              </div>
            </label>
            <div className="address-option disabled" aria-disabled>
              <input type="radio" name="payment" disabled />
              <div>
                <strong>
                  <CreditCard size={16} /> Cards, UPI & net banking
                </strong>
                <div className="muted small">Coming soon</div>
              </div>
            </div>
          </section>
        </div>

        <aside className="card summary-card">
          <h2>Order summary</h2>
          <ul className="mini-items">
            {items.map((i) => (
              <li key={i.productId}>
                <ProductImage product={i} className="thumb" />
                <span className="grow">
                  {i.name} <span className="muted">× {i.quantity}</span>
                </span>
                <span>{price(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <FreeDeliveryMeter subtotal={subtotal} />
          <SummaryLines subtotal={subtotal} count={count} />
          {error && <Alert>{error}</Alert>}
          <button className="btn btn-primary btn-lg btn-block" onClick={placeOrder} disabled={!addressId || adding || placing}>
            {placing ? <Spinner size={18} /> : <MapPin size={18} />} {placing ? "Placing order…" : "Place order"}
          </button>
          {!addressId && <p className="muted small center">Add a delivery address to continue</p>}
          <p className="muted small center">
            By placing this order you agree to pay {price(subtotal + deliveryFeeFor(subtotal))} on delivery. <Link to="/cart">Edit cart</Link>
          </p>
        </aside>
      </div>
    </div>
  );
}
