import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/hooks";
import { PageLoader } from "./ui";

// Wrap a page: sends logged-out visitors to /login (and back afterwards).
// With role="admin", customers see the home page instead.
export default function RequireAuth({ role, children }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) return <PageLoader />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}
