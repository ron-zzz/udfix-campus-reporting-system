import React from 'react';
import { FileText, Clock, CheckCircle2, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import DashboardCard from '../components/DashboardCard.jsx';
import PageHeader from '../components/PageHeader.jsx';
import ReportCard from '../components/ReportCard.jsx';
import SubmitReport from './SubmitReport.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { reports, notifications, markNotificationRead, markAllNotificationsRead, deleteOpenReport } = useReports();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const mine = reports.filter((report) => {
    const isCurrentUser = report.reporter === user?.name;
    const isAnonymous = report.reporter === 'Anonymous' && user?.role !== 'admin';
    return isCurrentUser || isAnonymous;
  });

  const total = mine.length;
  const pending = mine.filter((report) => report.status !== 'Resolved').length;
  const inProgress = mine.filter((report) => report.status === 'In Progress').length;
  const resolved = mine.filter((report) => report.status === 'Resolved').length;
  const recentMine = mine.slice(0, 3);
  const notificationsPreview = (notifications || []).filter((n) => !n.read).slice(0, 3);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${t('welcomeBackName')}, ${user?.name?.split(' ')[0] || 'Maria'}`}
        subtitle={t('submitReportDescription')}
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard label={t('totalReports')} value={total} icon={<FileText size={18} />} />
        <DashboardCard label={t('pendingReports')} value={pending} icon={<Clock size={18} />} iconBg="bg-amber-500/15" iconColor="text-amber-400" />
        <DashboardCard label={t('inProgress')} value={inProgress} icon={<Clock size={18} />} iconBg="bg-sky-500/15" iconColor="text-sky-400" />
        <DashboardCard label={t('resolvedReports')} value={resolved} icon={<CheckCircle2 size={18} />} />
      </div>
<div className="flex flex-wrap gap-2">
        <span className="px-3 py-1.5 rounded-full text-sm bg-sky-500/15 text-sky-400">Submitted: {mine.filter((r) => r.status === 'Submitted').length}</span>
        <span className="px-3 py-1.5 rounded-full text-sm bg-brand-500/15 text-brand-400">In Progress: {inProgress}</span>
        <span className="px-3 py-1.5 rounded-full text-sm bg-emerald-500/15 text-emerald-400">Resolved: {resolved}</span>
      </div>

      <div className="bg-bg-card border border-border rounded-2xl p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">My Recent Reports</h2>
          <button onClick={() => navigate('/report-tracking')} className="text-sm text-brand-400 hover:underline">View all</button>
        </div>
        {recentMine.length === 0 ? (
          <p className="text-muted text-sm">You haven’t submitted any reports yet.</p>
        ) : (
          <div className="space-y-4">
            {recentMine.map((r) => (
              <ReportCard
                key={r.id}
                report={r}
                onDelete={r.ownerId === user?.id && r.status !== 'Resolved' ? deleteOpenReport : undefined}
              />
            ))}
          </div>
        )}
      </div>

      <div className="bg-bg-card border border-border rounded-2xl p-4 sm:p-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-semibold">Notifications</h2>
          <div className="flex gap-2">
            <button onClick={markAllNotificationsRead} className="text-sm text-brand-400 hover:underline">Mark all read</button>
            <button onClick={() => navigate('/notifications')} className="text-sm text-muted hover:underline">View all</button>
          </div>
        </div>
        {notificationsPreview.length === 0 ? (
          <p className="text-muted text-sm">No unread notifications.</p>
        ) : (
          <div className="space-y-3">
            {notificationsPreview.map((n) => (
              <div key={n.id} className={`flex items-start gap-3 border rounded-2xl p-3 ${n.type === 'critical' || n.title?.toLowerCase().includes('anomaly') ? 'bg-red-500/5 border-red-500/40' : 'bg-bg-card border-border'}`}>
                <div className="flex-1">
                  <div className="font-medium text-sm">{n.title}</div>
                  {n.author && <div className="text-muted text-xs mt-0.5">from {n.author}</div>}
                  <div className="text-muted text-sm">{n.body}</div>
                </div>
                <button onClick={() => markNotificationRead(n.id)} className="text-brand-400 text-xs hover:underline shrink-0">
                  Mark read
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-bg-card border border-border rounded-2xl p-4 sm:p-6">
        <h2 className="text-xl font-semibold mb-3">Tips & Help</h2>
        <ul className="space-y-2 text-sm text-muted list-disc pl-5">
          <li>{t('submitReportAnswer')}</li>
          <li>{t('severityAnswer')}</li>
          <li>{t('emergencyAnswer')}</li>
        </ul>
      </div>

      <div className="bg-bg-card border border-border rounded-2xl p-4 sm:p-6">
        <div className="mb-4">
          <h2 className="text-xl font-semibold">{t('submitAReport')}</h2>
          <p className="text-muted text-sm mt-1">{t('submitReportDescription')}</p>
        </div>
        <SubmitReport embedded />
      </div>
    </div>
  );
}
