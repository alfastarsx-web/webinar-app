import { useEffect, useState } from 'react';
import { useAuth } from '../store/auth';
import { api } from '../lib/api';
import { demoUsers } from '../lib/demo';
import { formatDateTime } from '../lib/format';

export function UsersPage() {
  const isDemo = useAuth((s) => s.status === 'demo');
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [webhook, setWebhook] = useState('');
  const [webhookSaved, setWebhookSaved] = useState(false);

  const [form, setForm] = useState({ email: '', fullName: '', password: '', role: 'moderator' });

  async function refresh() {
    setLoading(true);
    if (isDemo) {
      setUsers(demoUsers);
      setWebhook('https://crm.example.uz/webhooks/leads');
    } else {
      setUsers(await api.listUsers().catch(() => []));
      const s = await api.getSettings().catch(() => ({ webhookUrl: '' }));
      setWebhook(s.webhookUrl ?? '');
    }
    setLoading(false);
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemo]);

  async function addUser() {
    if (!form.email || !form.password) return;
    if (isDemo) {
      setUsers((u) => [{ ...form, id: `d${Date.now()}`, isActive: true, createdAt: new Date().toISOString(), lastLoginAt: null }, ...u]);
    } else {
      await api.createUser(form).catch(() => {});
      await refresh();
    }
    setForm({ email: '', fullName: '', password: '', role: 'moderator' });
    setAdding(false);
  }

  async function toggleActive(u: any) {
    setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, isActive: !x.isActive } : x)));
    if (!isDemo) await api.updateUser(u.id, { isActive: !u.isActive }).catch(() => {});
  }

  async function remove(u: any) {
    if (!confirm(`${u.email} o‘chirilsinmi?`)) return;
    setUsers((list) => list.filter((x) => x.id !== u.id));
    if (!isDemo) await api.deleteUser(u.id).catch(() => {});
  }

  async function saveWebhook() {
    if (!isDemo) await api.updateSettings({ webhookUrl: webhook }).catch(() => {});
    setWebhookSaved(true);
    setTimeout(() => setWebhookSaved(false), 2000);
  }

  return (
    <div className="mx-auto h-full max-w-4xl overflow-y-auto thin-scroll px-5 py-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-semibold">Foydalanuvchilar va sozlamalar</h1>
          <p className="text-[13px] text-muted">Moderatorlar, webhook (faqat admin)</p>
        </div>
        <button className="btn-primary" onClick={() => setAdding((v) => !v)}>+ Moderator</button>
      </div>

      {adding && (
        <div className="card mb-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <input className="input" placeholder="Email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
            <input className="input" placeholder="To‘liq ism" value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} />
            <input className="input" type="password" placeholder="Parol (min 6)" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
            <select className="input" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
              <option value="moderator">Moderator</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setAdding(false)}>Bekor</button>
            <button className="btn-primary" onClick={addUser}>Qo‘shish</button>
          </div>
        </div>
      )}

      <div className="card mb-5 overflow-hidden">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-white/8 text-[12px] text-muted">
            <tr>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Ism</th>
              <th className="px-4 py-3">Rol</th>
              <th className="px-4 py-3">Oxirgi kirish</th>
              <th className="px-4 py-3 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">Yuklanmoqda…</td></tr>
            ) : users.map((u) => (
              <tr key={u.id} className="border-b border-white/5 last:border-0">
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3 text-muted">{u.fullName ?? '—'}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] ${u.role === 'admin' ? 'bg-primary/20 text-primary' : 'bg-white/5 text-muted'}`}>
                    {u.role === 'admin' ? 'Admin' : 'Moderator'}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    <button className="btn-ghost !px-3 !py-1.5" onClick={() => toggleActive(u)}>
                      {u.isActive ? 'Faolsizlantirish' : 'Faollashtirish'}
                    </button>
                    <button className="btn-ghost !px-2.5 !py-1.5 text-live/80" onClick={() => remove(u)}>O‘chirish</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card p-4">
        <div className="mb-2 text-[13px] font-semibold">Lead webhook (tashqi CRM)</div>
        <p className="mb-3 text-[12px] text-muted">Har bir yangi lead shu URL'ga POST so‘rov bilan yuboriladi (TZ 3.8.5).</p>
        <div className="flex gap-2">
          <input className="input" placeholder="https://crm.example.uz/webhooks/leads" value={webhook} onChange={(e) => setWebhook(e.target.value)} />
          <button className="btn-primary shrink-0" onClick={saveWebhook}>
            {webhookSaved ? '✓ Saqlandi' : 'Saqlash'}
          </button>
        </div>
      </div>
    </div>
  );
}
