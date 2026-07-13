import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const ProtectedRoute = ({ children, requiredRole }) => {
  const { user, triggerToast } = useApp();
  const location = useLocation();

  useEffect(() => {
    if (user && requiredRole && user.role !== requiredRole) {
      triggerToast(`Access Denied: ${requiredRole} privileges required.`, "error");
    }
  }, [user, requiredRole]);

  if (!user) {
    // Redirect to login but save the current location they were trying to go to
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    // If user doesn't have the required role, redirect to dashboard home
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;
