import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../providers/auth";
import { Failure, Skeleton } from "./ui";
export function Protected() {
  const { user, loading, me, signedOut } = useAuth();
  const location = useLocation();
  if (loading) return <Skeleton />;
  if (me.error && me.error.status !== 401) return <Failure query={me} />;
  return user ? (
    <Outlet />
  ) : (
    <Navigate
      to="/login"
      replace
      state={signedOut ? null : { from: location.pathname + location.search }}
    />
  );
}
