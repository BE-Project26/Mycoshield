import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ScanSearch,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { timeAgo } from '../lib/format';
import type { DashboardStats } from '../types';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api<DashboardStats>('/dashboard/stats')
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-bark-500">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Loader2 size={18} className="animate-spin text-forest-600" />
          Loading dashboard...
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="card p-6 text-center">
        <p className="font-medium text-alert">{error || 'Unable to load dashboard statistics.'}</p>
      </div>
    );
  }

  const aiReady = stats.aiStatus.configured && stats.aiStatus.reachable && stats.aiStatus.modelLoaded;
  const nonZeroCategories = stats.categoryBreakdown.filter((c) => c.count > 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-medium sm:text-5xl">Dashboard</h1>
          <p className="mt-1 text-bark-600">
            Welcome back, {user?.name}. Overview of your oyster mushroom image screenings.
          </p>
        </div>
        <Link to="/screen" className="btn-primary">
          <ScanSearch size={17} />
          Screen New Image
        </Link>
      </div>

      {!aiReady && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle size={19} className="mt-0.5 shrink-0 text-amber-700" />
          <div>
            <div className="font-semibold">AI model service not connected yet</div>
            <p className="mt-0.5 text-amber-800">
              {stats.aiStatus.reason ||
                'Set INFERENCE_URL in backend/.env and load trained model weights in ai-service/model/ to run live image screenings.'}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center justify-between text-sm text-bark-500">
            <span>Total screenings</span>
            <Sparkles size={17} className="text-forest-600" />
          </div>
          <div className="mt-3 font-display text-4xl font-medium">{stats.totalScreenings}</div>
          <div className="mt-1 text-xs text-bark-500">{stats.healthyRate}% healthy rate</div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-sm text-bark-500">
            <span>Healthy white</span>
            <CheckCircle2 size={17} className="text-forest-600" />
          </div>
          <div className="mt-3 font-display text-4xl font-medium text-forest-700">{stats.healthyCount}</div>
          <div className="mt-1 text-xs text-bark-500">Clean colonization or fruiting</div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-sm text-bark-500">
            <span>Contamination alerts</span>
            <ShieldAlert size={17} className="text-alert" />
          </div>
          <div className="mt-3 font-display text-4xl font-medium text-alert">{stats.contaminationCount}</div>
          <div className="mt-1 text-xs text-bark-500">Green, pink, or pest indicators</div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-sm text-bark-500">
            <span>Attention / Uncertain</span>
            <AlertTriangle size={17} className="text-amberlt" />
          </div>
          <div className="mt-3 font-display text-4xl font-medium text-amber-700">{stats.attentionCount}</div>
          <div className="mt-1 text-xs text-bark-500">Requires follow-up inspection</div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-2xl font-medium">14-day screening activity</h2>
          <p className="mt-1 text-sm text-bark-500">Daily screening outcomes across your account.</p>
          <div className="mt-4 h-64">
            {stats.totalScreenings === 0 ? (
              <div className="grid h-full place-items-center rounded-xl border border-dashed border-bark-200 text-center text-sm text-bark-500">
                No screening data yet. Upload a mushroom photo to populate trends.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.dailyTrend} margin={{ left: -20, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} stroke="#ece8df" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#867660', fontSize: 12 }} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#867660', fontSize: 12 }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #ece8df' }} />
                  <Area type="monotone" dataKey="healthy" name="Healthy" stroke="#3d7352" fill="#dfeae1" strokeWidth={2} />
                  <Area type="monotone" dataKey="attention" name="Attention" stroke="#c8923b" fill="none" strokeWidth={2} />
                  <Area type="monotone" dataKey="contaminated" name="Contaminated" stroke="#b4483a" fill="none" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-2xl font-medium">Category breakdown</h2>
          <p className="mt-1 text-sm text-bark-500">Distribution across the 8 visual screening classes.</p>
          <div className="mt-4 h-64">
            {nonZeroCategories.length === 0 ? (
              <div className="grid h-full place-items-center rounded-xl border border-dashed border-bark-200 text-center text-sm text-bark-500">
                Category counts will appear once screenings are recorded.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={nonZeroCategories} layout="vertical" margin={{ left: 10, right: 16 }}>
                  <CartesianGrid horizontal={false} stroke="#ece8df" />
                  <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#867660', fontSize: 12 }} />
                  <YAxis type="category" dataKey="category" width={145} tickLine={false} axisLine={false} tick={{ fill: '#14291e', fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #ece8df' }} />
                  <Bar dataKey="count" name="Screenings" fill="#2c5a40" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      <section className="card p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-medium">Recent screenings</h2>
          <Link to="/history" className="inline-flex items-center gap-1 text-sm font-semibold text-forest-700 hover:underline">
            View history
            <ArrowRight size={15} />
          </Link>
        </div>

        {stats.recentScreenings.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-bark-200 p-8 text-center">
            <p className="font-medium text-forest-900">No screenings recorded yet</p>
            <p className="mt-1 text-sm text-bark-500">
              Upload your first oyster mushroom photo to run an AI visual screening.
            </p>
            <Link to="/screen" className="btn-primary mt-4">
              <ScanSearch size={16} />
              Start Screening
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-bark-100">
            {stats.recentScreenings.map((item) => (
              <li key={item.id}>
                <Link
                  to={`/results/${item.id}`}
                  className="flex items-center gap-4 rounded-xl px-2 py-3 transition hover:bg-bark-50"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.predictedClass}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover bg-bark-100"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-forest-900">{item.predictedClass}</div>
                    <div className="text-xs text-bark-500">
                      {item.code} · Batch {item.batch} · {item.confidence.toFixed(1)}% confidence · {timeAgo(item.screenedAt)}
                    </div>
                  </div>
                  <StatusBadge status={item.healthStatus} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
