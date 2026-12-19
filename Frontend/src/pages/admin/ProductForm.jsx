import { useRef, useState } from "react";
import { ImageOff, Upload } from "lucide-react";
import { api } from "../../lib/api";
import { SUGGESTED_CATEGORIES } from "../../lib/categories";
import { Alert, Field, ProductImage, Spinner } from "../../components/ui";

const EMPTY = { name: "", category: "", unit: "", price: "", mrp: "", stock: "", description: "", image: "", isActive: true, featured: false };

// Add / edit product form, shown inside a modal.
export default function ProductForm({ product, categories, onSaved, onCancel }) {
  const [form, setForm] = useState(() =>
    product
      ? { ...EMPTY, ...product, mrp: product.mrp ?? "", description: product.description || "", unit: product.unit || "" }
      : EMPTY
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const body = new FormData();
      body.append("image", file);
      const d = await api("/api/uploads", { method: "POST", body });
      setForm((f) => ({ ...f, image: d.url }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    const body = {
      name: form.name,
      category: form.category,
      unit: form.unit,
      price: Number(form.price),
      mrp: form.mrp === "" ? "" : Number(form.mrp),
      stock: Number(form.stock || 0),
      description: form.description,
      image: form.image,
      isActive: form.isActive,
      featured: form.featured,
    };
    try {
      const d = product
        ? await api(`/api/products/${product._id}`, { method: "PUT", body })
        : await api("/api/products", { method: "POST", body });
      onSaved(d.product);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const allCategories = [...new Set([...SUGGESTED_CATEGORIES, ...categories])];

  return (
    <form className="form-grid" onSubmit={submit}>
      {error && <Alert>{error}</Alert>}

      <div className="image-picker span-2">
        {form.image ? <ProductImage product={form} className="thumb-xl" /> : <div className="thumb-xl image-empty"><ImageOff size={28} /></div>}
        <div className="stack-sm">
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={upload} hidden />
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current.click()} disabled={uploading}>
            {uploading ? <Spinner size={16} /> : <Upload size={16} />} {form.image ? "Replace image" : "Upload image"}
          </button>
          {form.image && (
            <button type="button" className="link-btn danger" onClick={() => setForm((f) => ({ ...f, image: "" }))}>
              Remove image
            </button>
          )}
          <span className="field-hint">JPG, PNG or WebP, up to 2 MB. Without an image, a category icon is shown.</span>
        </div>
      </div>

      <Field label="Product name" className="span-2">
        <input value={form.name} onChange={set("name")} required maxLength={120} placeholder="e.g. Fresh Tomatoes" />
      </Field>
      <Field label="Category">
        <input value={form.category} onChange={set("category")} list="category-list" required maxLength={50} placeholder="e.g. Vegetables" />
        <datalist id="category-list">
          {allCategories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </Field>
      <Field label="Pack size / unit" hint="e.g. 1 kg, 500 ml, 6 pcs">
        <input value={form.unit} onChange={set("unit")} maxLength={30} />
      </Field>
      <Field label="Selling price (₹)">
        <input type="number" value={form.price} onChange={set("price")} required min="0" step="0.01" />
      </Field>
      <Field label="MRP (₹)" hint="Optional. If higher than the price, a discount is shown">
        <input type="number" value={form.mrp} onChange={set("mrp")} min="0" step="0.01" />
      </Field>
      <Field label="Stock" hint="Units available to sell">
        <input type="number" value={form.stock} onChange={set("stock")} required min="0" step="1" />
      </Field>
      <div className="field">
        <span className="field-label">Visibility</span>
        <label className="checkbox">
          <input type="checkbox" checked={form.isActive} onChange={set("isActive")} /> Show in store
        </label>
        <label className="checkbox">
          <input type="checkbox" checked={form.featured} onChange={set("featured")} /> Feature on home page
        </label>
      </div>
      <Field label="Description" className="span-2">
        <textarea value={form.description} onChange={set("description")} rows={4} maxLength={2000} />
      </Field>

      <div className="form-actions span-2">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn btn-primary" disabled={saving || uploading}>
          {saving && <Spinner size={16} />} {product ? "Save changes" : "Add product"}
        </button>
      </div>
    </form>
  );
}
