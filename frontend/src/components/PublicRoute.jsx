import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Gate for public marketing pages (the landing page).
 * Authenticated students are sent straight into the application.
 */
const PublicRoute = ({ children }) => {
  const { user } = useAuth();

  if (user) {
    return <Navigate to="/feed" replace />;
  }

  return children;
};

export default PublicRoute;
