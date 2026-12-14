import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import LoadingSpinner from "../common/LoadingSpinner";

/**
 * Gate for guest pages (Login/Register): signed-in users are sent to the
 * Dashboard (or their intended destination), guests see the page. While
 * hydrating, shows the spinner instead of flashing the form.
 */
export default function PublicOnlyRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingSpinner label="Checking your session…" />;
  if (isAuthenticated) {
    const from = location.state?.from?.pathname;
    return <Navigate to={from || "/"} replace />;
  }
  return <Outlet />;
}
