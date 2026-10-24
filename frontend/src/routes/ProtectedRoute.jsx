import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../features/auth/context/AuthContext';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading TaskFlow...</p>
      </div>
    );
  }

  // In early dev preview, allow fallback if offline/mock
  const bypassAuthForPreview = false;

  if (!user && !bypassAuthForPreview) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
