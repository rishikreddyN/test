import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import type { UserRole } from "../store/authStore";

interface Props {
  children: React.ReactNode;
  role: UserRole;
  redirectTo?: string;
}

/** Redirects unauthenticated users or wrong-role users away from protected routes. */
export function ProtectedRoute({ children, role, redirectTo = "/" }: Props) {
  const { isAuthenticated, role: userRole } = useAuthStore();

  if (!isAuthenticated) return <Navigate to={redirectTo} replace />;
  if (role && userRole !== role) return <Navigate to={redirectTo} replace />;

  return <>{children}</>;
}
