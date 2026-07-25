import { useState } from 'react';
import { useAuth } from '../store/auth';

export function LoginPage() {
  const login = useAuth((s) => s.login);
  const enterDemo = useAuth((s) => s.enterDemo);
  const error = useAuth((s) => s.error);
  const loading = useAuth((s) => s.loading);

  const [email, setEmail] = useState('admin@webinar.uz');
  const [password, setPassword] = useState('');

  return (
    <div className="app-shell grid h-full place-items-center px-4">
      <div className="glass w-full max-w-sm rounded-2xl p-7 shadow-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-xl bg-primary/20 text-primary">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z" />
            </svg>
          </div>
          <h1 className="text-[18px] font-semibold">Vebinar — Admin panel</h1>
          <p className="mt-1 text-[13px] text-muted">Moderator/administrator kirishi</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            login(email.trim(), password);
          }}
          className="flex flex-col gap-3"
        >
          <div>
            <label className="label">Email</label>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@webinar.uz"
              autoComplete="username"
            />
          </div>
          <div>
            <label className="label">Parol</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-live/15 px-3 py-2 text-[12px] text-live">{error}</div>
          )}

          <button type="submit" className="btn-primary mt-1 py-2.5" disabled={loading}>
            {loading ? 'Kirilmoqda…' : 'Kirish'}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-[11px] text-muted">
          <div className="h-px flex-1 bg-white/10" /> yoki <div className="h-px flex-1 bg-white/10" />
        </div>

        <button onClick={enterDemo} className="btn-ghost w-full py-2.5">
          Demo rejimda ko‘rish
        </button>
      </div>
    </div>
  );
}
