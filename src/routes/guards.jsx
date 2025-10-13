import { Navigate, useLocation } from 'react-router-dom';

function isLoggedIn() {
  return Boolean(localStorage.getItem('access_token'));
}

export function RequireAuth({ children }) {
  const loc = useLocation();
  if (!isLoggedIn()) return <Navigate to="/login" state={{ from: loc }} replace />;
  return children;
}
