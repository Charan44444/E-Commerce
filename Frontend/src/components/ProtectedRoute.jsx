import { Navigate, useLocation } from "react-router-dom";
import { getToken, loginPath } from "../api";

// Sends visitors to the right login page when they have no session for `role`.
const ProtectedRoute = ({ role, children }) => {
  const location = useLocation();
  if (!getToken(role)) {
    return <Navigate to={loginPath(role)} replace state={{ from: location.pathname }} />;
  }
  return children;
};

export default ProtectedRoute;
