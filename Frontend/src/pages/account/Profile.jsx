import { useState } from "react";
import { api } from "../../lib/api";
import { useAuth, useUI } from "../../context/hooks";
import { date } from "../../lib/format";
import { Alert, Field, Spinner } from "../../components/ui";

function ProfileForm() {
  const { user, setUser } = useAuth();
  const { toast } = useUI();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const d = await api("/api/account/profile", { method: "PATCH", body: form });
      setUser(d.user);
      toast("Profile updated");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card form-grid" onSubmit={submit}>
      <h2 className="card-title span-2">Personal details</h2>
      {error && <Alert>{error}</Alert>}
      <Field label="Full name">
        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={80} autoComplete="name" />
      </Field>
      <Field label="Mobile number">
        <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required inputMode="tel" autoComplete="tel" />
      </Field>
      <Field label="Email" hint="Your email is used to log in and can't be changed here" className="span-2">
        <input value={user.email} disabled />
      </Field>
      <div className="form-actions span-2">
        <span className="muted small grow">Member since {date(user.createdAt)}</span>
        <button className="btn btn-primary" disabled={busy}>
          {busy && <Spinner size={16} />} Save changes
        </button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const { toast } = useUI();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.newPassword !== form.confirm) return setError("The new passwords don't match");
    setBusy(true);
    try {
      await api("/api/account/password", {
        method: "POST",
        body: { currentPassword: form.currentPassword, newPassword: form.newPassword },
      });
      setForm({ currentPassword: "", newPassword: "", confirm: "" });
      toast("Password changed. Other devices have been logged out.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <form className="card form-grid" onSubmit={submit}>
      <h2 className="card-title span-2">Change password</h2>
      {error && <Alert>{error}</Alert>}
      <Field label="Current password" className="span-2">
        <input type="password" value={form.currentPassword} onChange={set("currentPassword")} required autoComplete="current-password" />
      </Field>
      <Field label="New password" hint="At least 8 characters, with a letter and a number">
        <input type="password" value={form.newPassword} onChange={set("newPassword")} required minLength={8} autoComplete="new-password" />
      </Field>
      <Field label="Confirm new password">
        <input type="password" value={form.confirm} onChange={set("confirm")} required minLength={8} autoComplete="new-password" />
      </Field>
      <div className="form-actions span-2">
        <button className="btn btn-primary" disabled={busy}>
          {busy && <Spinner size={16} />} Update password
        </button>
      </div>
    </form>
  );
}

export default function Profile() {
  return (
    <>
      <div className="page-head">
        <h1>Profile & security</h1>
      </div>
      <div className="stack">
        <ProfileForm />
        <PasswordForm />
      </div>
    </>
  );
}
