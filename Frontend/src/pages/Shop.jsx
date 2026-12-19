import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SearchX, X } from "lucide-react";
import { api, qs } from "../lib/api";
import { plural } from "../lib/format";
import { ProductGrid, ProductGridSkeleton } from "../components/ProductCard";
import { Alert, Breadcrumbs, EmptyState, Pagination } from "../components/ui";

const SORTS = [
  ["newest", "Newest first"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["name", "Name: A to Z"],
];

// The URL holds every filter (?q=&category=&sort=&inStock=&page=), so results
// can be bookmarked, shared and navigated with the back button.
export default function Shop() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const category = params.get("category") || "";
  const sort = params.get("sort") || "newest";
  const inStock = params.get("inStock") === "1";
  const page = Number(params.get("page")) || 1;

  const [categories, setCategories] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/products/categories").then((d) => setCategories(d.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    setResult(null);
    setError("");
    api(`/api/products${qs({ q, category, sort, inStock: inStock ? 1 : "", page, limit: 16 })}`, { signal: ctrl.signal })
      .then(setResult)
      .catch((err) => err.name !== "AbortError" && setError(err.message));
    return () => ctrl.abort();
  }, [q, category, sort, inStock, page]);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };

  const title = q ? `Results for “${q}”` : category || "All products";

  return (
    <div className="container shop">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Shop", to: category || q ? "/shop" : undefined }, ...(category || q ? [{ label: title }] : [])]} />

      <div className="shop-layout">
        <aside className="filters" aria-label="Filters">
          <h3>Categories</h3>
          <div className="filter-list">
            <button className={!category ? "active" : ""} onClick={() => update({ category: "" })}>
              All products
            </button>
            {categories.map((c) => (
              <button key={c.name} className={category === c.name ? "active" : ""} onClick={() => update({ category: c.name })}>
                {c.name}
                <span className="count">{c.count}</span>
              </button>
            ))}
          </div>
          <h3>Availability</h3>
          <label className="checkbox">
            <input type="checkbox" checked={inStock} onChange={(e) => update({ inStock: e.target.checked ? "1" : "" })} />
            In stock only
          </label>
        </aside>

        <section>
          <div className="shop-toolbar">
            <div>
              <h1>{title}</h1>
              {result && <span className="muted">{plural(result.total, "product")}</span>}
            </div>
            <label className="sort">
              <span className="muted small">Sort by</span>
              <select value={sort} onChange={(e) => update({ sort: e.target.value === "newest" ? "" : e.target.value })}>
                {SORTS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {(q || category || inStock) && (
            <div className="active-filters">
              {q && (
                <button className="chip active" onClick={() => update({ q: "" })}>
                  “{q}” <X size={14} />
                </button>
              )}
              {category && (
                <button className="chip active" onClick={() => update({ category: "" })}>
                  {category} <X size={14} />
                </button>
              )}
              {inStock && (
                <button className="chip active" onClick={() => update({ inStock: "" })}>
                  In stock <X size={14} />
                </button>
              )}
              <button className="link-btn" onClick={() => setParams({})}>
                Clear all
              </button>
            </div>
          )}

          {error && <Alert>{error}</Alert>}
          {!result && !error && <ProductGridSkeleton count={8} />}
          {result && result.items.length === 0 && (
            <EmptyState icon={SearchX} title="No products found" action={<button className="btn btn-primary" onClick={() => setParams({})}>Browse all products</button>}>
              Try a different search or remove some filters.
            </EmptyState>
          )}
          {result && result.items.length > 0 && (
            <>
              <ProductGrid products={result.items} />
              <Pagination page={result.page} pages={result.pages} onChange={(p) => { update({ page: String(p) }); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
