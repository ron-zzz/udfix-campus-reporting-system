import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid } from 'recharts';
import { FileText, Clock, CheckCircle2, AlertTriangle, Copy } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import DashboardCard from '../components/DashboardCard.jsx';
import ReportCard from '../components/ReportCard.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { CATEGORIES, MONTHLY_TRENDS, DEMO_REPORTS } from '../lib/mockData';

const SEV_COLORS = { Critical: '#f87171', Major: '#fbbf24', Moderate: '#38bdf8', Minor: '#4ade80' };

export default function AdminDashboard() {
  const { reports } = useReports();
  const navigate = useNavigate();
  const displayReports = [...DEMO_REPORTS, ...reports];

  const total = displayReports.length;
  const newReports = displayReports.filter((r) => r.status === 'Submitted').length;
  const critical = displayReports.filter((r) => r.severity === 'Critical').length;
  const inProgress = displayReports.filter((r) => r.status === 'In Progress').length;
  const resolved = displayReports.filter((r) => ['Resolved', 'Closed'].includes(r.status)).length;

  const byCategory = useMemo(
    () => CATEGORIES.map((c) => ({ category: c.replace(' Issue', '').replace(' Concern', ''), count: displayReports.filter((r) => r.category === c).length })).filter((d) => d.count > 0),
    [displayReports]
  );

  const bySeverity = useMemo(
    () => ['Critical', 'Major', 'Moderate', 'Minor'].map((s) => ({ name: s, value: displayReports.filter((r) => r.severity === s).length })),
    [displayReports]
  );

  const criticalReports = displayReports.filter((r) => r.severity === 'Critical').slice(0, 3);
  const anomalies = displayReports.filter((r) => r.isAnomaly);
  const duplicates = displayReports.filter((r) => r.isDuplicate);

  return (
    <div>
      <PageHeader title="Admin Dashboard" subtitle="Campus-wide overview of facility reports and trends." />

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <DashboardCard label="Total Reports" value={total} icon={<FileText size={18} />} trend="14% vs last month" />
        <DashboardCard label="New Reports" value={newReports} icon={<Clock size={18} />} trend="6% vs last month" iconBg="bg-sky-500/15" iconColor="text-sky-400" />
        <DashboardCard label="Critical Reports" value={critical} icon={<AlertTriangle size={18} />} trend="3% vs last month" iconBg="bg-red-500/15" iconColor="text-red-400" />
        <DashboardCard label="In Progress" value={inProgress} icon={<Clock size={18} />} trend="5% vs last month" iconBg="bg-amber-500/15" iconColor="text-amber-400" />
        <DashboardCard label="Resolved Reports" value={resolved} icon={<CheckCircle2 size={18} />} trend="9% vs last month" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold mb-1">Reports by Category</h3>
          <p className="text-muted text-xs mb-3">Distribution across concern types</p>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={byCategory} layout="vertical" margin={{ left: 20 }}>
              <XAxis type="number" stroke="#8fb3a0" fontSize={11} />
              <YAxis type="category" dataKey="category" stroke="#8fb3a0" fontSize={11} width={90} />
              <Tooltip contentStyle={{ background: '#0f1f17', border: '1px solid #1e3a2a', borderRadius: 8 }} />
              <Bar dataKey="count" fill="#22c55e" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold mb-1">Damage Severity Distribution</h3>
          <p className="text-muted text-xs mb-3">By severity level</p>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={bySeverity} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85}>
                {bySeverity.map((d) => <Cell key={d.name} fill={SEV_COLORS[d.name]} />)}
              </Pie>
              <Legend />
              <Tooltip contentStyle={{ background: '#0f1f17', border: '1px solid #1e3a2a', borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-bg-card border border-border rounded-2xl p-5 mb-6">
        <h3 className="font-semibold mb-1">Monthly Submissions</h3>
        <p className="text-muted text-xs mb-3">Reports over the year</p>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={MONTHLY_TRENDS}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e3a2a" />
            <XAxis dataKey="month" stroke="#8fb3a0" fontSize={11} />
            <YAxis stroke="#8fb3a0" fontSize={11} />
            <Tooltip contentStyle={{ background: '#0f1f17', border: '1px solid #1e3a2a', borderRadius: 8 }} />
            <Line type="monotone" dataKey="reports" stroke="#22c55e" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div>
          <h3 className="font-semibold mb-3">Recent Critical Reports</h3>
          <div className="space-y-4">
            {criticalReports.map((r) => <ReportCard key={r.id} report={r} />)}
            {criticalReports.length === 0 && <p className="text-muted text-sm">No critical reports right now.</p>}
          </div>
        </div>
        <div className="space-y-6">
          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><AlertTriangle size={16} className="text-red-400"/> Anomaly Alerts</h3>
            <div className="space-y-2">
              {anomalies.map((r) => (
                <button key={r.id} onClick={() => navigate(`/reports/${r.id}`)} className="w-full text-left flex items-center justify-between text-sm bg-bg-soft rounded-xl px-3 py-2 hover:bg-border/40">
                  <span>{r.id} — {r.title}</span>
                  <span className="text-red-400 text-xs">Flagged</span>
                </button>
              ))}
              {anomalies.length === 0 && <p className="text-muted text-sm">No anomalies detected.</p>}
            </div>
          </div>
          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><Copy size={16} className="text-pink-400"/> Possible Duplicate Reports</h3>
            <div className="space-y-2">
              {duplicates.map((r) => (
                <button key={r.id} onClick={() => navigate(`/reports/${r.id}`)} className="w-full text-left flex items-center justify-between text-sm bg-bg-soft rounded-xl px-3 py-2 hover:bg-border/40">
                  <span>{r.id} — {r.title}</span>
                  <span className="text-pink-400 text-xs">of {r.duplicateOf}</span>
                </button>
              ))}
              {duplicates.length === 0 && <p className="text-muted text-sm">No possible duplicates found.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
