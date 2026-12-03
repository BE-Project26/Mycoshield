import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';
import type { HealthStatus } from '../types';

export const STATUS_META: Record<
  HealthStatus,
  { label: string; badgeClass: string; color: string; icon: typeof CheckCircle2 }
> = {
  healthy: {
    label: 'Healthy',
    badgeClass: 'bg-forest-50 text-forest-700 ring-forest-200',
    color: '#3d7352',
    icon: CheckCircle2
  },
  attention: {
    label: 'Needs attention',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200',
    color: '#c8923b',
    icon: AlertTriangle
  },
  contaminated: {
    label: 'Contaminated',
    badgeClass: 'bg-red-50 text-alert ring-red-200',
    color: '#b4483a',
    icon: ShieldAlert
  },
  uncertain: {
    label: 'Low confidence',
    badgeClass: 'bg-bark-100 text-bark-700 ring-bark-300',
    color: '#867660',
    icon: HelpCircle
  }
};

export function StatusBadge({ status }: { status: HealthStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${meta.badgeClass}`}
    >
      <Icon size={13} />
      {meta.label}
    </span>
  );
}
