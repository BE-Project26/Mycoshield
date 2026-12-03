import type { HealthStatus } from '../types';
import { STATUS_META } from './StatusBadge';

export function ConfidenceRing({
  value,
  status,
  size = 132,
  label = 'confidence'
}: {
  value: number;
  status: HealthStatus;
  size?: number;
  label?: string;
}) {
  const r = (size - 14) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#ece8df" strokeWidth={10} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={STATUS_META[status].color}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped / 100)}
          style={{ transition: 'stroke-dashoffset 0.6s ease-out' }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="font-display text-2xl font-medium sm:text-3xl">{clamped.toFixed(1)}%</div>
        <div className="text-xs text-bark-500">{label}</div>
      </div>
    </div>
  );
}
