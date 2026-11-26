import React from 'react';
import { Link } from 'react-router-dom';
import { Skeleton } from './Skeleton.jsx';

// One count on a status board (put cells inside a `.status-board`). With `to`, the whole cell
// links to the matching (pre-filtered) list. `tone="warning"` underlines it with hazard stripes,
// for a count that needs action. While `loading`, a placeholder replaces the number so a
// misleading "0" never flashes.
export default function DashboardCard({ label, value, icon, to, hint, tone, loading = false, className = '' }) {
  const body = (
    <>
      <span className="flex items-center gap-2 text-sm font-medium text-muted">
        {icon && <span aria-hidden="true" className="shrink-0">{icon}</span>}
        {label}
      </span>
      {loading ? (
        <Skeleton className="h-10 w-16" />
      ) : (
        <span className="font-display text-4xl font-semibold leading-none tabular-nums text-ink">{value}</span>
      )}
      {hint && !loading && <span className="text-xs text-muted">{hint}</span>}
      {tone === 'warning' && !loading && <span aria-hidden="true" className="hazard absolute inset-x-0 bottom-0 h-1.5" />}
    </>
  );
  const base = `relative flex flex-col gap-3 bg-bg-card p-4 sm:p-5 ${className}`;

  if (to) {
    // The board clips its cells (overflow-hidden), so the focus ring is drawn inside the cell.
    return <Link to={to} className={`${base} transition-colors hover:bg-bg-soft focus-visible:[outline-offset:-4px]`}>{body}</Link>;
  }
  return <div className={base}>{body}</div>;
}
