import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { FileText, Clock, CheckCircle2, AlertTriangle, Plus, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import DashboardCard from '../components/DashboardCard.jsx';
import ReportCard from '../components/ReportCard.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { MONTHLY_TRENDS } from '../lib/mockData';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { reports, notifications } = useReports();
  const navigate = useNavigate();

  const mine = reports.filter((r) => r.reporter === user?.name || r.reporter === 'Anonymous');
  const list = mine.length ? mine : reports;

  const total = list.length;
  const pending = list.filter((r) => !['Resolved', 'Closed', 'Duplicate'].includes(r.status)).length;
  const resolved = list.filter((r) => r.status === 'Resolved').length;
  const critical = list.filter((r) => r.severity === 'Critical').length;

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.name?.split(' ')[0] || 'Student'} \u{1F44B}`}
        subtitle="Here's an overview of your campus reports."
        action={
          <button onClick={() => navigate('/submit-report')} className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white px-4 py-2.5 rounded-xl font-medium">
            <Plus size={16} /> Quick Submit
          </button>
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <DashboardCard label="Total Reports" value={total} icon={<FileText size={18} />} trend="12% vs last month" />
        <DashboardCard label="Pending Reports" value={pending} icon={<Clock size={18} />} trend="4% vs last month" trendUp={false} iconBg="bg-amber-500/15" iconColor="text-amber-400" />
        <DashboardCard label="Resolved Reports" value={resolved} icon={<CheckCircle2 size={18} />} trend="8% vs last month" />
        <DashboardCard label="Critical Reports" value={critical} icon={<AlertTriangle size={18} />} trend="2% vs last month" iconBg="bg-red-500/15" iconColor="text-red-400" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-lg">Recent Reports</h2>
            <button onClick={() => navigate('/report-tracking')} className="text-brand-400 text-sm hover:underline">View all →</button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {list.slice(0, 4).map((r) => (
              <ReportCard key={r.id} report={r} />
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-1">Submission Activity</h3>
            <p className="text-muted text-xs mb-3">Your reports over time</p>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={MONTHLY_TRENDS}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e3a2a" />
                <XAxis dataKey="month" stroke="#8fb3a0" fontSize={11} />
                <YAxis stroke="#8fb3a0" fontSize={11} />
                <Tooltip contentStyle={{ background: '#0f1f17', border: '1px solid #1e3a2a', borderRadius: 8 }} />
                <Line type="monotone" dataKey="reports" stroke="#22c55e" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><Bell size={16} className="text-brand-400"/> Notifications</h3>
            <div className="space-y-3">
              {notifications.slice(0, 3).map((n) => (
                <div key={n.id} className="flex gap-2 text-sm">
                  <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.read ? 'bg-border' : 'bg-brand-500'}`} />
                  <div>
                    <div className="font-medium">{n.title}</div>
                    <div className="text-muted text-xs">{n.body}</div>
                    <div className="text-muted text-xs mt-0.5">{n.date}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
