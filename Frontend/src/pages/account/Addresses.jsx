import { useState } from "react";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../../lib/api";
import { useAuth, useUI } from "../../context/hooks";
import AddressForm from "../../components/AddressForm";
import Modal from "../../components/Modal";
import { EmptyState } from "../../components/ui";

export default function Addresses() {
  const { user, setUser } = useAuth();
  const { toast, confirm } = useUI();
  const [editing, setEditing] = useState(null); // null | "new" | address
  const addresses = user.addresses || [];

  const update = (list) => setUser({ ...user, addresses: list });

  const save = async (form) => {
    const d =
      editing === "new"
        ? await api("/api/account/addresses", { method: "POST", body: form })
        : await api(`/api/account/addresses/${editing._id}`, { method: "PUT", body: form });
    update(d.addresses);
    setEditing(null);
    toast(editing === "new" ? "Address added" : "Address updated");
  };

  const remove = async (a) => {
    if (!(await confirm({ title: "Delete this address?", message: `${a.label}: ${a.line1}, ${a.city}`, confirmLabel: "Delete", danger: true }))) return;
    try {
      const d = await api(`/api/account/addresses/${a._id}`, { method: "DELETE" });
      update(d.addresses);
      toast("Address deleted", "info");
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const makeDefault = async (a) => {
    try {
      const d = await api(`/api/account/addresses/${a._id}/default`, { method: "POST" });
      update(d.addresses);
    } catch (err) {
      toast(err.message, "error");
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>Addresses</h1>
        {addresses.length > 0 && (
          <button className="btn btn-primary" onClick={() => setEditing("new")}>
            <Plus size={16} /> Add address
          </button>
        )}
      </div>

      {addresses.length === 0 ? (
        <EmptyState icon={MapPin} title="No saved addresses" action={<button className="btn btn-primary" onClick={() => setEditing("new")}><Plus size={16} /> Add address</button>}>
          Save an address to check out faster.
        </EmptyState>
      ) : (
        <div className="address-grid">
          {addresses.map((a) => (
            <div key={a._id} className={`card address-card ${a.isDefault ? "is-default" : ""}`}>
              <div className="address-option-head">
                <span className="tag">{a.label}</span>
                {a.isDefault && <span className="tag tag-green">Default</span>}
              </div>
              <address className="address-block">
                <strong>{a.fullName}</strong>
                <span>{a.line1}</span>
                {a.line2 && <span>{a.line2}</span>}
                <span>
                  {a.city}, {a.state} {a.pincode}
                </span>
                <span className="muted">Phone: {a.phone}</span>
              </address>
              <div className="address-card-actions">
                <button className="link-btn" onClick={() => setEditing(a)}>
                  <Pencil size={14} /> Edit
                </button>
                <button className="link-btn danger" onClick={() => remove(a)}>
                  <Trash2 size={14} /> Delete
                </button>
                {!a.isDefault && (
                  <button className="link-btn" onClick={() => makeDefault(a)}>
                    Set as default
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <Modal title={editing === "new" ? "Add a new address" : "Edit address"} onClose={() => setEditing(null)}>
          <AddressForm
            initial={editing === "new" ? undefined : editing}
            defaults={{ fullName: user.name, phone: user.phone }}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </>
  );
}
