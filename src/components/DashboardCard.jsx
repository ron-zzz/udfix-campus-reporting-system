import React from 'react';

export default function DashboardCard({ label, value, icon, trend, trendUp = true, iconBg = 'bg-brand-500/15', iconColor = 'text-brand-400' }) {
  return (
    <div className="soft-panel flex flex-col gap-4 p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-glow">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted">{label}</span>
        <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${iconBg} ${iconColor}`}>
          {icon}
        </div>
      </div>
      <div className="text-3xl font-bold tracking-tight text-ink">{value}</div>
      {trend && (
        <div className={`flex items-center gap-1 text-xs font-medium ${trendUp ? 'text-brand-400' : 'text-red-400'}`}>
          <span>{trendUp ? '▲' : '▼'}</span>
          <span>{trend}</span>
        </div>
      )}
    </div>
  );
}
