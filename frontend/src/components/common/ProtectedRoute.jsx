import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { Spinner } from "../ui/index.js";

export function getHomePath(role) {
  if (role === "Provider") return "/provider";
  if (role === "Admin") return "/admin";
  return "/dashboard";
}

export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <main className="protected-route-loading"><Spinner label="Checking your session" /></main>;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles?.length && !roles.includes(user.role)) return <Navigate to={getHomePath(user.role)} replace />;
  return <Outlet />;
}
