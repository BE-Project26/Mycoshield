import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Loader2, Shield, ShieldAlert, Users } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { AdminScreening, AdminStats, AdminUser } from '../types';

export default function Admin() {
  const { user: currentUser } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [screenings, setScreenings] = useState<AdminScreening[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, usersRes, screeningsRes] = await Promise.all([
        api<AdminStats>('/admin/stats'),
        api<{ users: AdminUser[] }>('/admin/users'),
        api<{ items: AdminScreening[] }>('/admin/screenings?limit=25')
      ]);
      setStats(statsRes);
      setUsers(usersRes.users);
      setScreenings(screeningsRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const updateUser = async (targetId: string, patch: { role?: 'user' | 'admin'; isActive?: boolean }) => {
    setUpdatingId(targetId);
    setError('');
    try {
      const res = await api<{ user: AdminUser }>(`/admin/users/${targetId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch)
      });
      setUsers((prev) => prev.map((u) => (u.id === targetId ? { ...u, ...res.user } : u)));
      const refreshed = await api<AdminStats>('/admin/stats');
      setStats(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user.');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-bark-500">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Loader2 size={18} className="animate-spin text-forest-600" />
          Loading admin dashboard...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-medium sm:text-5xl">Admin Dashboard</h1>
        <p className="mt-1 text-bark-600">Manage user accounts and monitor screening activity across MycoShield.</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-alert">
          {error}
        </div>
      )}

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card p-5">
            <div className="flex items-center justify-between text-sm text-bark-500">
              <span>Registered users</span>
              <Users size={17} className="text-forest-600" />
            </div>
            <div className="mt-3 font-display text-4xl font-medium">{stats.totalUsers}</div>
            <div className="mt-1 text-xs text-bark-500">{stats.activeUsers} active accounts</div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between text-sm text-bark-500">
              <span>Administrators</span>
              <Shield size={17} className="text-forest-600" />
            </div>
            <div className="mt-3 font-display text-4xl font-medium">{stats.adminCount}</div>
            <div className="mt-1 text-xs text-bark-500">Role-protected access</div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between text-sm text-bark-500">
              <span>Platform screenings</span>
              <Activity size={17} className="text-forest-600" />
            </div>
            <div className="mt-3 font-display text-4xl font-medium">{stats.totalScreenings}</div>
            <div className="mt-1 text-xs text-bark-500">{stats.healthyCount} healthy results</div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between text-sm text-bark-500">
              <span>Contamination flags</span>
              <ShieldAlert size={17} className="text-alert" />
            </div>
            <div className="mt-3 font-display text-4xl font-medium text-alert">{stats.contaminationCount}</div>
            <div className="mt-1 text-xs text-bark-500">{stats.attentionCount} attention / uncertain</div>
          </div>
        </div>
      )}

      <section className="card overflow-hidden">
        <div className="border-b border-bark-100 px-6 py-4">
          <h2 className="text-2xl font-medium">Registered users</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-bark-50 text-xs uppercase tracking-wide text-bark-500">
              <tr>
                <th className="px-6 py-3">User</th>
                <th className="px-4 py-3">Farm</th>
                <th className="px-4 py-3">Screenings</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bark-100">
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                const busy = updatingId === u.id;
                return (
                  <tr key={u.id} className="hover:bg-bark-50/50">
                    <td className="px-6 py-3.5">
                      <div className="font-semibold text-forest-900">{u.name}</div>
                      <div className="text-xs text-bark-500">{u.email}</div>
                    </td>
                    <td className="px-4 py-3.5 text-bark-600">{u.farm || '—'}</td>
                    <td className="px-4 py-3.5 font-medium">{u.screeningCount}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.role === 'admin'
                            ? 'bg-forest-100 text-forest-800'
                            : 'bg-bark-100 text-bark-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.isActive ? 'bg-forest-50 text-forest-700' : 'bg-red-50 text-alert'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {isSelf ? (
                        <span className="text-xs text-bark-400">Current account</span>
                      ) : (
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => updateUser(u.id, { role: u.role === 'admin' ? 'user' : 'admin' })}
                            className="btn-ghost !px-3 !py-1.5 text-xs"
                          >
                            {u.role === 'admin' ? 'Make user' : 'Make admin'}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => updateUser(u.id, { isActive: !u.isActive })}
                            className="btn-ghost !px-3 !py-1.5 text-xs"
                          >
                            {u.isActive ? 'Disable' : 'Activate'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-bark-100 px-6 py-4">
          <h2 className="text-2xl font-medium">Recent screening activity</h2>
        </div>
        {screenings.length === 0 ? (
          <p className="p-6 text-sm text-bark-500">No screenings recorded on the platform yet.</p>
        ) : (
          <ul className="divide-y divide-bark-100">
            {screenings.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/results/${item.id}`} className="font-semibold text-forest-800 hover:underline">
                      {item.code}
                    </Link>
                    <span className="text-sm text-forest-900">{item.predictedClass}</span>
                    <StatusBadge status={item.healthStatus} />
                  </div>
                  <div className="mt-1 text-xs text-bark-500">
                    {item.user ? `${item.user.name} (${item.user.email})` : 'Unknown user'} ·{' '}
                    {item.confidence.toFixed(1)}% · {formatDateTime(item.screenedAt)}
                  </div>
                </div>
                <Link to={`/results/${item.id}`} className="btn-ghost !px-3 !py-1.5 text-xs">
                  Inspect
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
