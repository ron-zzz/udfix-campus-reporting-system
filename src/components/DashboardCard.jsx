import React from 'react';
import { Link } from 'react-router-dom';

// Stat tile. With `to`, the whole card links to the matching (pre-filtered) list.
export default function DashboardCard({ label, value, icon, to, hint, iconBg = 'bg-brand-500/15', iconColor = 'text-accent', className = '' }) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-muted">{label}</span>
        <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${iconBg} ${iconColor}`}>
          {icon}
        </span>
      </div>
      <div className="text-3xl font-bold tracking-tight text-ink">{value}</div>
      {hint && <div className="-mt-2 text-xs text-muted">{hint}</div>}
    </>
  );
  const base = `soft-panel flex flex-col gap-4 p-5 ${className}`;

  if (to) {
    return <Link to={to} className={`${base} transition hover:-translate-y-0.5 hover:shadow-glow`}>{body}</Link>;
  }
  return <div className={base}>{body}</div>;
}
