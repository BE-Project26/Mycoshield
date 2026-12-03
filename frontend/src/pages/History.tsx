import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Loader2, ScanSearch, Search, SearchX, Trash2 } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { StatusBadge } from '../components/StatusBadge';
import { DETECTION_CATEGORIES } from '../data/categories';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { DetectionCategory, HealthStatus, Screening } from '../types';

const STATUS_FILTERS: { key: 'all' | HealthStatus; label: string }[] = [
  { key: 'all', label: 'All statuses' },
  { key: 'healthy', label: 'Healthy' },
  { key: 'attention', label: 'Needs attention' },
  { key: 'contaminated', label: 'Contaminated' },
  { key: 'uncertain', label: 'Low confidence' }
];

export default function History() {
  const [items, setItems] = useState<Screening[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'all' | HealthStatus>('all');
  const [category, setCategory] = useState<'all' | DetectionCategory>('all');
  const [deleteTarget, setDeleteTarget] = useState<Screening | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadScreenings = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (status !== 'all') params.set('status', status);
    if (category !== 'all') params.set('category', category);
    params.set('limit', '100');

    try {
      const data = await api<{ items: Screening[] }>(`/screenings?${params.toString()}`);
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load screening history.');
    } finally {
      setLoading(false);
    }
  }, [q, status, category]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadScreenings();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadScreenings]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api(`/screenings/${encodeURIComponent(deleteTarget.code)}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete record.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-medium sm:text-5xl">Screening History</h1>
          <p className="mt-1 text-bark-600">Search, filter, inspect, or remove past oyster mushroom screenings.</p>
        </div>
        <Link to="/screen" className="btn-primary">
          <ScanSearch size={17} />
          New Screening
        </Link>
      </div>

      <div className="card space-y-4 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_16rem]">
          <div className="relative">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-bark-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by code (MS-...), condition, or batch"
              className="input-field pl-10"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as 'all' | DetectionCategory)}
            aria-label="Filter by detection category"
            className="input-field"
          >
            <option value="all">All 8 categories</option>
            {DETECTION_CATEGORIES.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setStatus(f.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                status === f.key
                  ? 'bg-forest-700 text-white'
                  : 'bg-bark-50 text-forest-800 ring-1 ring-bark-200 hover:bg-bark-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-alert">
          {error}
        </div>
      )}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="grid place-items-center py-16 text-sm text-bark-500">
            <div className="flex items-center gap-2">
              <Loader2 size={18} className="animate-spin text-forest-600" />
              Loading records...
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="grid place-items-center px-6 py-16 text-center">
            <SearchX size={32} className="text-bark-400" />
            <p className="mt-3 text-lg font-semibold text-forest-900">No screening records found</p>
            <p className="mt-1 text-sm text-bark-500">
              {q || status !== 'all' || category !== 'all'
                ? 'Try clearing your search or filter selections.'
                : 'Upload an oyster mushroom image to create your first screening.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-bark-100">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center gap-4 px-5 py-4 transition hover:bg-bark-50/70"
              >
                <img
                  src={item.imageUrl}
                  alt={item.predictedClass}
                  className="h-14 w-14 shrink-0 rounded-xl bg-bark-100 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-semibold text-forest-900">{item.predictedClass}</span>
                    <StatusBadge status={item.healthStatus} />
                  </div>
                  <div className="mt-1 text-xs text-bark-500">
                    {item.code} · Batch {item.batch} · {item.confidence.toFixed(1)}% confidence ·{' '}
                    {formatDateTime(item.screenedAt)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link to={`/results/${item.id}`} className="btn-ghost !px-3.5 !py-2">
                    <Eye size={15} />
                    View
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete ${item.code}`}
                    className="btn-ghost !px-3 !py-2 !text-alert"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete screening record?"
        message={
          deleteTarget
            ? `Permanently delete ${deleteTarget.code} (${deleteTarget.predictedClass}) and its stored image?`
            : ''
        }
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
