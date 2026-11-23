import React from 'react';
import { Link } from 'react-router-dom';
import { Skeleton } from './Skeleton.jsx';

const TONES = {
  // Draws attention to a count that needs action (e.g. reports pending review).
  warning: 'border-amber-500/50 border-l-4 border-l-amber-500 bg-amber-500/10',
};

// Stat tile. With `to`, the whole card links to the matching (pre-filtered) list.
// While `loading`, a placeholder replaces the number so a misleading "0" never flashes.
export default function DashboardCard({ label, value, icon, to, hint, tone, loading = false, iconBg = 'bg-brand-500/15', iconColor = 'text-accent', className = '' }) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-muted">{label}</span>
        <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${iconBg} ${iconColor}`}>
          {icon}
        </span>
      </div>
      {loading ? (
        <Skeleton className="h-9 w-16" />
      ) : (
        <div className="text-3xl font-bold tabular-nums tracking-tight text-ink">{value}</div>
      )}
      {hint && !loading && <div className="-mt-2 text-xs text-muted">{hint}</div>}
    </>
  );
  const base = `soft-panel flex flex-col gap-4 p-5 ${(!loading && TONES[tone]) || ''} ${className}`;

  if (to) {
    return <Link to={to} className={`${base} transition hover:-translate-y-0.5 hover:shadow-glow`}>{body}</Link>;
  }
  return <div className={base}>{body}</div>;
}
