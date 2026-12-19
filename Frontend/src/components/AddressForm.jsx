import { useState } from "react";
import { Alert, Field, Spinner } from "./ui";

const EMPTY = { label: "Home", fullName: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "", isDefault: false };

const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan",
  "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

// Used for both adding and editing an address. onSubmit should return a
// promise; its error message is shown in the form.
export default function AddressForm({ initial, defaults, onSubmit, onCancel, submitLabel = "Save address" }) {
  const [form, setForm] = useState({ ...EMPTY, ...defaults, ...initial });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form className="form-grid" onSubmit={submit}>
      {error && <Alert>{error}</Alert>}
      <div className="chip-group span-2" role="radiogroup" aria-label="Address type">
        {["Home", "Work", "Other"].map((l) => (
          <button type="button" key={l} className={`chip ${form.label === l ? "active" : ""}`} onClick={() => setForm((f) => ({ ...f, label: l }))} aria-pressed={form.label === l}>
            {l}
          </button>
        ))}
      </div>
      <Field label="Full name">
        <input value={form.fullName} onChange={set("fullName")} required autoComplete="name" maxLength={80} />
      </Field>
      <Field label="Mobile number">
        <input value={form.phone} onChange={set("phone")} required inputMode="tel" autoComplete="tel" placeholder="10-digit mobile" maxLength={14} />
      </Field>
      <Field label="Flat, house no., building" className="span-2">
        <input value={form.line1} onChange={set("line1")} required autoComplete="address-line1" maxLength={150} />
      </Field>
      <Field label="Area, street, landmark (optional)" className="span-2">
        <input value={form.line2} onChange={set("line2")} autoComplete="address-line2" maxLength={150} />
      </Field>
      <Field label="City">
        <input value={form.city} onChange={set("city")} required autoComplete="address-level2" maxLength={60} />
      </Field>
      <Field label="PIN code">
        <input value={form.pincode} onChange={set("pincode")} required inputMode="numeric" pattern="\d{6}" title="6-digit PIN code" maxLength={6} autoComplete="postal-code" />
      </Field>
      <Field label="State" className="span-2">
        <select value={form.state} onChange={set("state")} required autoComplete="address-level1">
          <option value="">Select state</option>
          {STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      <label className="checkbox span-2">
        <input type="checkbox" checked={form.isDefault} onChange={set("isDefault")} /> Make this my default address
      </label>
      <div className="form-actions span-2">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button className="btn btn-primary" disabled={saving}>
          {saving && <Spinner size={16} />} {submitLabel}
        </button>
      </div>
    </form>
  );
}
