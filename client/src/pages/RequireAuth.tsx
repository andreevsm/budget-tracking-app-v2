import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import type { ReactNode } from "react";

export const RequireAuth = ({ children }: { children: ReactNode }) => {
  const navigate = useNavigate();

  useEffect(() => {
    const onUnauthorized = () => navigate("/login", { replace: true });

    window.addEventListener("budget:unauthorized", onUnauthorized);
    return () =>
      window.removeEventListener("budget:unauthorized", onUnauthorized);
  }, [navigate]);

  return <>{children}</>;
};
