import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireAdmin = false,
}) => {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-28">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-sand" />
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="h-28 animate-pulse rounded-xl bg-sand" />
          <div className="h-28 animate-pulse rounded-xl bg-sand" />
          <div className="h-28 animate-pulse rounded-xl bg-sand" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};
