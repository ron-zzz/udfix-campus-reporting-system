import React, { useState } from 'react';
import { Bell, CheckCircle2, AlertTriangle, Info, Copy } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { useReports } from '../context/ReportsContext.jsx';

const ICONS = {
  info: <Info size={16} className="text-sky-400" />,
  critical: <AlertTriangle size={16} className="text-red-400" />,
  success: <CheckCircle2 size={16} className="text-brand-400" />,
  warning: <Copy size={16} className="text-pink-400" />,
};

const FILTERS = ['All', 'Unread', 'info', 'critical', 'success', 'warning'];

export default function Notifications() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useReports();
  const [filter, setFilter] = useState('All');

  const filtered = notifications.filter((n) => {
    if (filter === 'All') return true;
    if (filter === 'Unread') return !n.read;
    return n.type === filter;
  });

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Stay updated on your reports and campus activity."
        action={
          <button onClick={markAllNotificationsRead} className="border border-border hover:bg-bg-soft px-4 py-2.5 rounded-xl text-sm font-medium">
            Mark all as read
          </button>
        }
      />

      <div className="flex gap-2 mb-5 flex-wrap">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-sm capitalize ${filter === f ? 'bg-brand-600 text-white' : 'border border-border text-muted hover:bg-bg-soft'}`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((n) => (
          <div key={n.id} className={`flex items-start gap-3 border rounded-2xl p-4 ${n.type === 'critical' || n.title?.toLowerCase().includes('anomaly') ? 'bg-red-500/5 border-red-500/40' : n.read ? 'bg-bg-card border-border' : 'bg-bg-card border-brand-600/50'}`}>
            <div className="w-9 h-9 rounded-xl bg-bg-soft flex items-center justify-center shrink-0">
              {ICONS[n.type] || <Bell size={16} />}
            </div>
            <div className="flex-1">
              <div className="font-medium">{n.title}</div>
              {n.author && <div className="text-muted text-xs mt-0.5">from {n.author}</div>}
              <div className="text-muted text-sm">{n.body}</div>
              <div className="text-muted text-xs mt-1">{n.date}</div>
            </div>
            {!n.read && (
              <button onClick={() => markNotificationRead(n.id)} className="text-brand-400 text-xs hover:underline shrink-0">
                Mark as read
              </button>
            )}
          </div>
        ))}
        {filtered.length === 0 && <p className="text-muted text-center py-12">No notifications here.</p>}
      </div>
    </div>
  );
}
