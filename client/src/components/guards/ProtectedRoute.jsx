import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import LoadingSpinner from "../common/LoadingSpinner";

/**
 * Gate for authenticated areas: renders the child route(s) via <Outlet/>
 * when signed in; otherwise redirects to /login, remembering the intended
 * destination so login can return the user there. While the session is
 * hydrating (stored token being validated) shows the spinner instead of
 * flashing Login.
 */
export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingSpinner label="Checking your session…" />;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}
