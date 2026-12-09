import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, allowedRoles = ['USER'] }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
      </div>
    );
  }

  const currentRole = user?.role || 'USER';
  if (!allowedRoles.includes(currentRole)) {
    if (currentRole === 'SUPER_ADMIN') return <Navigate to="/admin/dashboard" replace />;
    if (currentRole === 'HOSPITAL') return <Navigate to="/hospital/dashboard" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
