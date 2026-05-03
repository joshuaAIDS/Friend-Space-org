import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
  requireApproved?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  requireAdmin = false, 
  requireApproved = true 
}) => {
  const { user, profile, loading, isApproved, isAdmin, isPending, isRejected, isNew } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If no profile yet, they need to sign up properly
  const isAdminEmail = user?.email?.toLowerCase() === 'ideathonigirs@gmail.com' || 
                       user?.email?.toLowerCase() === 'igirs777@gmail.com';

  if (!profile && !isAdminEmail) {
    // If we are not on the join-request page, redirect there (unless signing up/logging in)
    if (location.pathname !== '/join-request' && location.pathname !== '/signup' && location.pathname !== '/login') {
       return <Navigate to="/join-request" replace />;
    }
    return <>{children}</>;
  }

  // Handle account status redirections
  // CRITICAL: Ensure we don't redirect if we are already on the target page
  
  // If we are on a state page but are already approved/admin, go to dashboard
  const isStatePage = ['/pending', '/rejected', '/join-request'].includes(location.pathname);
  if (isStatePage && (isApproved || isAdmin)) {
    return <Navigate to="/dashboard" replace />;
  }

  if (isRejected && !['/rejected', '/join-request'].includes(location.pathname)) {
    return <Navigate to="/rejected" replace />;
  }

  // If user is new (has profile but no request submitted yet)
  if (isNew && location.pathname !== '/join-request') {
    return <Navigate to="/join-request" replace />;
  }

  // If user has a pending request
  if (isPending && !['/pending', '/profile'].includes(location.pathname)) {
     return <Navigate to="/pending" replace />;
  }

  // If we are on a page that requires approval but we aren't approved
  if (requireApproved && !isApproved && !isAdmin) {
    if (isPending && location.pathname !== '/pending') {
      return <Navigate to="/pending" replace />;
    }
    if (isNew && location.pathname !== '/join-request') {
      return <Navigate to="/join-request" replace />;
    }
    if (!profile && location.pathname !== '/join-request') {
      return <Navigate to="/join-request" replace />;
    }
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};
