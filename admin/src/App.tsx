import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './store/auth';
import { LoginPage } from './pages/LoginPage';
import { WebinarsPage } from './pages/WebinarsPage';
import { LivePage } from './pages/LivePage';
import { UsersPage } from './pages/UsersPage';
import { Shell } from './components/Shell';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const status = useAuth((s) => s.status);
  const location = useLocation();
  if (status === 'checking') {
    return <div className="app-shell grid h-full place-items-center text-muted">Yuklanmoqda…</div>;
  }
  if (status === 'guest') {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <Shell>{children}</Shell>;
}

export default function App() {
  const init = useAuth((s) => s.init);
  const status = useAuth((s) => s.status);

  useEffect(() => {
    init();
  }, [init]);

  return (
    <Routes>
      <Route
        path="/login"
        element={status === 'authed' || status === 'demo' ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/"
        element={
          <RequireAuth>
            <WebinarsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/webinars/:id/live"
        element={
          <RequireAuth>
            <LivePage />
          </RequireAuth>
        }
      />
      <Route
        path="/users"
        element={
          <RequireAuth>
            <UsersPage />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
