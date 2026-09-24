import React from 'react';
import { FileText, Clock, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import DashboardCard from '../components/DashboardCard.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SubmitReport from './SubmitReport.jsx';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { reports } = useReports();

  const mine = reports.filter((report) => {
    const isCurrentUser = report.reporter === user?.name;
    const isAnonymous = report.reporter === 'Anonymous' && user?.role !== 'admin';
    return isCurrentUser || isAnonymous;
  });

  const total = mine.length;
  const pending = mine.filter((report) => !['Resolved', 'Closed', 'Duplicate'].includes(report.status)).length;
  const inProgress = mine.filter((report) => report.status === 'In Progress').length;
  const resolved = mine.filter((report) => report.status === 'Resolved').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name?.split(' ')[0] || 'Maria'}`}
        subtitle="Report facility damage, equipment problems, or unsafe conditions inside the ICT Building."
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard label="Total Reports" value={total} icon={<FileText size={18} />} />
        <DashboardCard label="Pending Reports" value={pending} icon={<Clock size={18} />} iconBg="bg-amber-500/15" iconColor="text-amber-400" />
        <DashboardCard label="In Progress" value={inProgress} icon={<Clock size={18} />} iconBg="bg-sky-500/15" iconColor="text-sky-400" />
        <DashboardCard label="Resolved Reports" value={resolved} icon={<CheckCircle2 size={18} />} />
      </div>

      <div className="bg-bg-card border border-border rounded-2xl p-4 sm:p-6">
        <div className="mb-4">
          <h2 className="text-xl font-semibold">Submit a Report</h2>
          <p className="text-muted text-sm mt-1">Report damaged facilities, equipment problems, or unsafe conditions inside the ICT Building.</p>
        </div>
        <SubmitReport embedded />
      </div>
    </div>
  );
}
