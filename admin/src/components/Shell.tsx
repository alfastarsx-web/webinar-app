import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth';

export function Shell({ children }: { children: React.ReactNode }) {
  const user = useAuth((s) => s.user);
  const status = useAuth((s) => s.status);
  const logout = useAuth((s) => s.logout);
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  return (
    <div className="app-shell flex h-full flex-col">
      <header className="glass-bar sticky top-0 z-30 flex items-center justify-between border-b border-white/5 px-5 py-3">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/20 text-primary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z" />
            </svg>
          </div>
          <span className="text-[15px] font-semibold">Vebinar Admin</span>
          {status === 'demo' && (
            <span className="rounded-full bg-primary/20 px-2 py-0.5 text-[11px] text-primary">demo</span>
          )}
        </Link>

        <nav className="flex items-center gap-1">
          <NavItem to="/" label="Vebinarlar" />
          {isAdmin && <NavItem to="/users" label="Foydalanuvchilar" />}
        </nav>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-[13px] font-medium leading-tight">{user?.fullName ?? user?.email}</div>
            <div className="text-[11px] text-muted">{user?.role === 'admin' ? 'Administrator' : 'Moderator'}</div>
          </div>
          <button
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            className="btn-ghost"
          >
            Chiqish
          </button>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-hidden">{children}</main>
    </div>
  );
}

function NavItem({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
          isActive ? 'bg-white/10 text-white' : 'text-muted hover:text-white'
        }`
      }
    >
      {label}
    </NavLink>
  );
}
