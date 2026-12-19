import { useCallback, useEffect, useState } from "react";
import { Search, ShieldCheck, ShieldOff, Trash2, Users } from "lucide-react";
import { api, qs } from "../../lib/api";
import { useAuth, useUI } from "../../context/hooks";
import { date, price } from "../../lib/format";
import { Alert, EmptyState, Pagination, Spinner } from "../../components/ui";

export default function Customers() {
  const { user: me } = useAuth();
  const { toast, confirm } = useUI();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api(`/api/admin/users${qs({ q, role, page })}`)
      .then((d) => {
        setResult(d);
        setError("");
      })
      .catch((err) => setError(err.message));
  }, [q, role, page]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const changeRole = async (u, newRole) => {
    const ok = await confirm({
      title: newRole === "admin" ? `Make ${u.name} an admin?` : `Remove admin access from ${u.name}?`,
      message:
        newRole === "admin"
          ? "Admins can manage products, orders and customers, and can change other admins."
          : "They will become a regular customer and lose access to the admin panel immediately.",
      confirmLabel: newRole === "admin" ? "Make admin" : "Remove admin",
      danger: newRole !== "admin",
    });
    if (!ok) return;
    try {
      await api(`/api/admin/users/${u._id}/role`, { method: "PATCH", body: { role: newRole } });
      toast(newRole === "admin" ? `${u.name} is now an admin` : `${u.name} is now a customer`);
      load();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const remove = async (u) => {
    const ok = await confirm({
      title: `Delete ${u.name}'s account?`,
      message: "Their login and saved addresses are removed. Their past orders are kept for your records.",
      confirmLabel: "Delete account",
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/api/admin/users/${u._id}`, { method: "DELETE" });
      toast("Account deleted", "info");
      load();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Customers</h1>
          {result && <span className="muted">{result.total} accounts</span>}
        </div>
      </div>

      <div className="toolbar card">
        <div className="search search-sm">
          <Search size={16} aria-hidden />
          <input type="search" placeholder="Search by name, email or phone" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search customers" />
        </div>
        <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Role">
          <option value="">All roles</option>
          <option value="customer">Customers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {error && <Alert>{error}</Alert>}
      {!result && !error && <Spinner />}
      {result?.items.length === 0 && <EmptyState icon={Users} title="No accounts found">Try a different search.</EmptyState>}

      {result?.items.length > 0 && (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Joined</th>
                <th className="num">Orders</th>
                <th className="num">Spent</th>
                <th>Role</th>
                <th className="actions-col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((u) => {
                const isMe = u._id === me._id;
                return (
                  <tr key={u._id}>
                    <td>
                      <div className="cell-product">
                        <span className="avatar">{u.name.charAt(0).toUpperCase()}</span>
                        <div>
                          <strong>
                            {u.name} {isMe && <span className="muted small">(you)</span>}
                          </strong>
                          <div className="muted small">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{u.phone || <span className="muted">—</span>}</td>
                    <td className="muted">{u.createdAt ? date(u.createdAt) : "—"}</td>
                    <td className="num">{u.orderCount}</td>
                    <td className="num">{price(u.totalSpent)}</td>
                    <td>{u.role === "admin" ? <span className="tag tag-violet">Admin</span> : <span className="tag">Customer</span>}</td>
                    <td className="actions-col">
                      {!isMe && (
                        <>
                          {u.role === "admin" ? (
                            <button className="icon-btn" title="Remove admin access" aria-label={`Remove admin access from ${u.name}`} onClick={() => changeRole(u, "customer")}>
                              <ShieldOff size={16} />
                            </button>
                          ) : (
                            <button className="icon-btn" title="Make admin" aria-label={`Make ${u.name} an admin`} onClick={() => changeRole(u, "admin")}>
                              <ShieldCheck size={16} />
                            </button>
                          )}
                          <button className="icon-btn danger" title="Delete account" aria-label={`Delete ${u.name}`} onClick={() => remove(u)}>
                            <Trash2 size={16} />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {result && <Pagination page={result.page} pages={result.pages} onChange={setPage} />}
    </>
  );
}
