import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Leaf, ShieldCheck, Truck } from "lucide-react";
import { useAuth, useUI } from "../context/hooks";
import { Alert, Field, Spinner } from "../components/ui";
import { Logo } from "../layouts/StoreLayout";

// Only allow redirects inside this site (never to another domain).
const safeNext = (next) => (next && next.startsWith("/") && !next.startsWith("//") ? next : null);

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth">
      <div className="auth-panel">
        <Logo />
        <div>
          <h2>Fresh groceries, delivered.</h2>
          <ul>
            <li>
              <Leaf size={18} /> Quality-checked produce and essentials
            </li>
            <li>
              <Truck size={18} /> Free delivery on orders above ₹499
            </li>
            <li>
              <ShieldCheck size={18} /> Secure accounts and cash on delivery
            </li>
          </ul>
        </div>
        <span className="small">© {new Date().getFullYear()} Grocery Mart</span>
      </div>
      <div className="auth-form-wrap">
        <div className="auth-form">
          <div className="auth-mobile-logo">
            <Logo />
          </div>
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

function PasswordInput({ value, onChange, autoComplete, minLength }) {
  const [show, setShow] = useState(false);
  return (
    <div className="input-group">
      <input type={show ? "text" : "password"} value={value} onChange={onChange} required autoComplete={autoComplete} minLength={minLength} />
      <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export function LoginPage() {
  const { user, ready, login } = useAuth();
  const { toast } = useUI();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (ready && user && !busy) return <Navigate to={next || (user.role === "admin" ? "/admin" : "/")} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const u = await login(form.email, form.password);
      toast(`Welcome back, ${u.name.split(" ")[0]}!`);
      navigate(next || (u.role === "admin" ? "/admin" : "/"), { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Log in" subtitle="Welcome back! Log in to shop and track your orders.">
      <form onSubmit={submit} className="stack">
        {error && <Alert>{error}</Alert>}
        <Field label="Email">
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="email" autoFocus />
        </Field>
        <Field label="Password">
          <PasswordInput value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="current-password" />
        </Field>
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>
          {busy && <Spinner size={18} />} Log in
        </button>
      </form>
      <p className="auth-switch">
        New to Grocery Mart? <Link to={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Create an account</Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { user, ready, register } = useAuth();
  const { toast } = useUI();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (ready && user && !busy) return <Navigate to={next || "/"} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const strongEnough = form.password.length >= 8 && /[A-Za-z]/.test(form.password) && /\d/.test(form.password);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const u = await register(form);
      toast(`Welcome to Grocery Mart, ${u.name.split(" ")[0]}!`);
      navigate(next || "/", { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="It takes less than a minute.">
      <form onSubmit={submit} className="stack">
        {error && <Alert>{error}</Alert>}
        <Field label="Full name">
          <input value={form.name} onChange={set("name")} required autoComplete="name" maxLength={80} autoFocus />
        </Field>
        <Field label="Email">
          <input type="email" value={form.email} onChange={set("email")} required autoComplete="email" />
        </Field>
        <Field label="Mobile number" hint="We'll use this for delivery updates">
          <input value={form.phone} onChange={set("phone")} required inputMode="tel" autoComplete="tel" placeholder="10-digit mobile number" />
        </Field>
        <Field label="Password" hint="At least 8 characters, with a letter and a number">
          <PasswordInput value={form.password} onChange={set("password")} autoComplete="new-password" minLength={8} />
          {form.password && (
            <span className={`strength ${strongEnough ? "ok" : ""}`}>{strongEnough ? "✓ Strong enough" : "Too weak"}</span>
          )}
        </Field>
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>
          {busy && <Spinner size={18} />} Create account
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Log in</Link>
      </p>
    </AuthShell>
  );
}

export function NotFound() {
  return (
    <div className="container section">
      <div className="empty-state">
        <div className="big-404">404</div>
        <h3>Page not found</h3>
        <p className="muted">The page you are looking for doesn't exist or has moved.</p>
        <Link to="/" className="btn btn-primary">
          Go to home page
        </Link>
      </div>
    </div>
  );
}
