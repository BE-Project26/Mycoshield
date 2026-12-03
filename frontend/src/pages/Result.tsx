import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  ClipboardList,
  Eye,
  Info,
  Loader2,
  ScanSearch,
  Trash2
} from 'lucide-react';
import { ConfidenceRing } from '../components/ConfidenceRing';
import { ConfirmModal } from '../components/ConfirmModal';
import { STATUS_META, StatusBadge } from '../components/StatusBadge';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { Screening } from '../types';

export default function Result() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [screening, setScreening] = useState<Screening | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    api<Screening>(`/screenings/${encodeURIComponent(id)}`)
      .then((data) => {
        if (!cancelled) {
          setScreening(data);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load screening result.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleDelete = async () => {
    if (!screening) return;
    setDeleting(true);
    try {
      await api(`/screenings/${encodeURIComponent(screening.code)}`, { method: 'DELETE' });
      navigate('/history', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete screening.');
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-bark-500">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Loader2 size={18} className="animate-spin text-forest-600" />
          Loading screening result...
        </div>
      </div>
    );
  }

  if (error || !screening) {
    return (
      <div className="card mx-auto max-w-lg p-8 text-center">
        <h1 className="text-3xl font-medium">Screening unavailable</h1>
        <p className="mt-2 text-sm text-bark-600">{error || 'This screening record could not be found.'}</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/history" className="btn-ghost">
            Back to History
          </Link>
          <Link to="/screen" className="btn-primary">
            New Screening
          </Link>
        </div>
      </div>
    );
  }

  const accent = STATUS_META[screening.healthStatus].color;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/history" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 hover:underline">
          <ArrowLeft size={16} />
          Back to History
        </Link>
        <button type="button" onClick={() => setConfirmOpen(true)} className="btn-ghost !text-alert">
          <Trash2 size={16} />
          Delete Record
        </button>
      </div>

      {screening.isLowConfidence && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-700" />
          <div>
            <div className="font-semibold">Low-confidence prediction (Uncertain)</div>
            <p className="mt-0.5 text-amber-800">
              Model confidence ({screening.confidence.toFixed(1)}%) is below the reliability threshold. Retake the photo under
              clear, even lighting and inspect the sample manually before taking action.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="card overflow-hidden p-4 lg:col-span-2">
          <img
            src={screening.imageUrl}
            alt={screening.predictedClass}
            className="aspect-square w-full rounded-xl bg-bark-100 object-cover"
          />
          <div className="mt-3 flex items-center justify-between text-xs text-bark-500">
            <span>Record {screening.code}</span>
            <span>Model: {screening.modelVersion}</span>
          </div>
        </div>

        <div className="card flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge status={screening.healthStatus} />
              <span className="rounded-full bg-bark-100 px-3 py-1 text-xs font-medium text-bark-700">
                Batch: {screening.batch}
              </span>
            </div>
            <h1 className="mt-3 text-4xl font-medium text-forest-950 sm:text-5xl">{screening.predictedClass}</h1>
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-bark-500">
              <Calendar size={15} />
              Screened on {formatDateTime(screening.screenedAt)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <ConfidenceRing value={screening.confidence} status={screening.healthStatus} />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-bark-500">
                <Eye size={14} className="text-forest-700" />
                Detection Explanation
              </div>
              <p className="text-sm leading-relaxed text-bark-700">{screening.explanation}</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-bark-100 bg-bark-50 p-3.5 text-xs text-bark-600">
            <Info size={16} className="mt-0.5 shrink-0 text-forest-700" />
            <span>{screening.disclaimer}</span>
          </div>
        </div>
      </div>

      {screening.scores.length > 0 && (
        <section className="card p-6">
          <h2 className="text-2xl font-medium">Class probability breakdown</h2>
          <ul className="mt-4 space-y-3">
            {screening.scores.map((score, idx) => (
              <li
                key={score.label}
                className="grid grid-cols-[minmax(0,11rem)_1fr_3.75rem] items-center gap-3 text-sm sm:grid-cols-[15rem_1fr_4rem]"
              >
                <span className="truncate font-medium text-forest-900">{score.label}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-bark-100">
                  <span
                    className="block h-full rounded-full"
                    style={{
                      width: `${Math.max(0, Math.min(100, score.value))}%`,
                      backgroundColor: idx === 0 ? accent : '#bfb299'
                    }}
                  />
                </span>
                <span className="text-right font-semibold text-bark-700">{score.value.toFixed(1)}%</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card p-6">
        <h2 className="flex items-center gap-2 text-2xl font-medium">
          <ClipboardList size={20} className="text-forest-700" />
          Recommended next steps
        </h2>
        <ul className="mt-4 space-y-3 text-sm text-bark-700">
          {screening.recommendations.map((step) => (
            <li key={step} className="flex items-start gap-3">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-forest-600" />
              <span>{step}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link to="/screen" className="btn-primary">
          <ScanSearch size={17} />
          Screen Another Image
        </Link>
        <Link to="/dashboard" className="btn-ghost">
          Go to Dashboard
        </Link>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete screening record?"
        message={`This will permanently delete screening ${screening.code} (${screening.predictedClass}) and its uploaded image.`}
        confirmLabel="Delete Screening"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
