import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { HOME } from '../utils/constants.js';

// Hanya untuk kenyamanan tampilan. Pembatasan sungguhan tetap harus dicek di Express.
export default function ProtectedRoute({ role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loading">Memuat…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={HOME[user.role]} replace />;
  return <Outlet />;
}