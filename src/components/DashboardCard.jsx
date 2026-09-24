import React from 'react';

export default function DashboardCard({ label, value, icon, trend, trendUp = true, iconBg = 'bg-brand-500/15', iconColor = 'text-brand-400' }) {
  return (
    <div className="bg-bg-card border border-border rounded-2xl p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-muted text-sm">{label}</span>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${iconBg} ${iconColor}`}>{icon}</div>
      </div>
      <div className="text-3xl font-bold">{value}</div>
      {trend && (
        <div className={`text-xs font-medium ${trendUp ? 'text-brand-400' : 'text-red-400'}`}>
          {trendUp ? '▲' : '▼'} {trend}
        </div>
      )}
    </div>
  );
}
