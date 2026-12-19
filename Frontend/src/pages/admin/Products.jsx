import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Boxes, Eye, EyeOff, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import { api, qs } from "../../lib/api";
import { price, plural } from "../../lib/format";
import { useUI } from "../../context/hooks";
import Modal from "../../components/Modal";
import { Alert, EmptyState, Pagination, ProductImage, Spinner } from "../../components/ui";
import ProductForm from "./ProductForm";

export default function Products() {
  const { toast, confirm } = useUI();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const category = params.get("category") || "";
  const lowStock = params.get("lowStock") === "1";
  const page = Number(params.get("page")) || 1;

  const [search, setSearch] = useState(q);
  const [result, setResult] = useState(null);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | product

  const load = useCallback(() => {
    api(`/api/products${qs({ all: 1, q, category, lowStock: lowStock ? 1 : "", page, limit: 20, sort: "name" })}`)
      .then((d) => {
        setResult(d);
        setError("");
      })
      .catch((err) => setError(err.message));
  }, [q, category, lowStock, page]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    api("/api/products/categories").then((d) => setCategories(d.categories.map((c) => c.name))).catch(() => {});
  }, [result]);

  // Debounced search box.
  useEffect(() => {
    const t = setTimeout(() => search !== q && update({ q: search }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };

  const patch = async (p, body, message) => {
    try {
      await api(`/api/products/${p._id}`, { method: "PUT", body });
      toast(message);
      load();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const remove = async (p) => {
    const ok = await confirm({
      title: `Delete “${p.name}”?`,
      message: "It will be removed from the store. Past orders keep their copy. To hide it temporarily, use “Hide” instead.",
      confirmLabel: "Delete product",
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/api/products/${p._id}`, { method: "DELETE" });
      toast("Product deleted", "info");
      load();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Products</h1>
          {result && <span className="muted">{plural(result.total, "product")}</span>}
        </div>
        <button className="btn btn-primary" onClick={() => setEditing("new")}>
          <Plus size={16} /> Add product
        </button>
      </div>

      <div className="toolbar card">
        <div className="search search-sm">
          <Search size={16} aria-hidden />
          <input type="search" placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" />
        </div>
        <select value={category} onChange={(e) => update({ category: e.target.value })} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <label className="checkbox">
          <input type="checkbox" checked={lowStock} onChange={(e) => update({ lowStock: e.target.checked ? "1" : "" })} /> Low stock only
        </label>
      </div>

      {error && <Alert>{error}</Alert>}
      {!result && !error && <Spinner />}
      {result?.items.length === 0 && (
        <EmptyState icon={Boxes} title={q || category || lowStock ? "No matching products" : "No products yet"} action={<button className="btn btn-primary" onClick={() => setEditing("new")}><Plus size={16} /> Add product</button>}>
          {q || category || lowStock ? "Try a different search or filter." : "Add your first product to start selling."}
        </EmptyState>
      )}

      {result?.items.length > 0 && (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th className="num">Price</th>
                <th className="num">Stock</th>
                <th>Status</th>
                <th className="actions-col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((p) => (
                <tr key={p._id} className={p.isActive ? "" : "row-muted"}>
                  <td>
                    <div className="cell-product">
                      <ProductImage product={p} className="thumb" />
                      <div>
                        <strong>{p.name}</strong>
                        {p.featured && <Star size={14} className="text-warning star" aria-label="Featured" />}
                        <div className="muted small">{p.unit}</div>
                      </div>
                    </div>
                  </td>
                  <td>{p.category}</td>
                  <td className="num">
                    {price(p.price)}
                    {p.mrp > p.price && <div className="muted small"><s>{price(p.mrp)}</s></div>}
                  </td>
                  <td className="num">
                    <span className={p.stock === 0 ? "tag tag-red" : p.stock <= 5 ? "tag tag-amber" : ""}>{p.stock}</span>
                  </td>
                  <td>{p.isActive ? <span className="tag tag-green">Active</span> : <span className="tag">Hidden</span>}</td>
                  <td className="actions-col">
                    <button className="icon-btn" title="Edit" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}>
                      <Pencil size={16} />
                    </button>
                    <button
                      className="icon-btn"
                      title={p.isActive ? "Hide from store" : "Show in store"}
                      aria-label={p.isActive ? `Hide ${p.name}` : `Show ${p.name}`}
                      onClick={() => patch(p, { isActive: !p.isActive }, p.isActive ? "Product hidden from store" : "Product visible in store")}
                    >
                      {p.isActive ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                    <button className="icon-btn danger" title="Delete" aria-label={`Delete ${p.name}`} onClick={() => remove(p)}>
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {result && <Pagination page={result.page} pages={result.pages} onChange={(p) => update({ page: String(p) })} />}

      {editing && (
        <Modal title={editing === "new" ? "Add product" : "Edit product"} onClose={() => setEditing(null)} size="lg">
          <ProductForm
            product={editing === "new" ? null : editing}
            categories={categories}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              toast(editing === "new" ? "Product added" : "Product updated");
              setEditing(null);
              load();
            }}
          />
        </Modal>
      )}
    </>
  );
}
