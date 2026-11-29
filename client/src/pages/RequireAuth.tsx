import { getRefreshToken } from "@/auth/tokenStore";
import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

export const RequireAuth = ({ children }: { children: ReactNode }) => {
  const isAuthenticated = Boolean(getRefreshToken());

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};
