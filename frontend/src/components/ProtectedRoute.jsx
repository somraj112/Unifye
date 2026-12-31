import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = () => {
  const { user, loading, signedOut } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  // Students who signed out land on the public landing page; anyone who simply
  // opened a protected link while logged out is sent to the login screen.
  return user ? (
    <Outlet key={user._id} />
  ) : (
    <Navigate to={signedOut ? '/' : '/login'} replace />
  );
};

export default ProtectedRoute;
