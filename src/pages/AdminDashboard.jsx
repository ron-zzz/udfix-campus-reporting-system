import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid } from 'recharts';
import { FileText, Clock, CheckCircle2, AlertTriangle, Copy } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import DashboardCard from '../components/DashboardCard.jsx';
import ReportCard from '../components/ReportCard.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { CATEGORIES, MONTHLY_TRENDS, normalizeSeverity, normalizeStatus } from '../lib/mockData';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';

const SEV_COLORS = { Severe: '#e66b68', Moderate: '#d99a25', Mild: '#008363' };
const AXIS_COLOR = 'var(--muted-color)';
const GRID_COLOR = 'var(--border-color)';
const TOOLTIP_STYLE = { background: 'var(--surface-color)', border: '1px solid var(--border-color)', borderRadius: 8, color: 'var(--ink-color)' };

export default function AdminDashboard() {
  const { reports } = useReports();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const displayReports = reports.map((report) => ({
    ...report,
    severity: normalizeSeverity(report.severity),
    status: normalizeStatus(report.status),
  }));

  const total = displayReports.length;
  const newReports = displayReports.filter((r) => r.status === 'Submitted').length;
  const severe = displayReports.filter((r) => r.severity === 'Severe').length;
  const inProgress = displayReports.filter((r) => r.status === 'In Progress').length;
  const resolved = displayReports.filter((r) => r.status === 'Resolved').length;

  const byCategory = useMemo(
    () => CATEGORIES.map((c) => ({ category: translateOption(c, t), count: displayReports.filter((r) => r.category === c).length })).filter((d) => d.count > 0),
    [displayReports, t]
  );

  const bySeverity = useMemo(
    () => ['Severe', 'Moderate', 'Mild'].map((s) => ({ key: s, name: translateOption(s, t), value: displayReports.filter((r) => r.severity === s).length })),
    [displayReports, t]
  );

  const localizedMonthlyTrends = MONTHLY_TRENDS.map((item) => ({ ...item, month: t(`month${item.month}`) }));
  const severeReports = displayReports.filter((r) => r.severity === 'Severe').slice(0, 3);
  const anomalies = displayReports.filter((r) => r.isAnomaly);
  const duplicates = displayReports.filter((r) => r.isDuplicate);

  return (
    <div>
      <PageHeader title={t('adminDashboard')} subtitle={t('campusOverview')} />

      {anomalies.length > 0 && (
        <div className="mb-6 bg-red-500/10 border border-red-500/40 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-2 text-red-400 font-semibold mb-3">
            <AlertTriangle size={18} /> {anomalies.length} Anomaly Alert{anomalies.length > 1 ? 's' : ''} Requiring Priority Review
          </div>
          <div className="space-y-2">
            {anomalies.slice(0, 5).map((r) => (
              <button key={r.id} onClick={() => navigate(`/reports/${r.id}`)} className="w-full text-left flex items-center justify-between text-sm bg-bg-soft rounded-xl px-3 py-2 hover:bg-border/40">
                <span className="text-ink">{r.id} — {r.title}</span>
                <span className="text-red-400 text-xs font-semibold">Flagged</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <DashboardCard label={t('totalReports')} value={total} icon={<FileText size={18} />} trend={`14% ${t('vsLastMonth')}`} />
        <DashboardCard label={t('newReports')} value={newReports} icon={<Clock size={18} />} trend={`6% ${t('vsLastMonth')}`} iconBg="bg-sky-500/15" iconColor="text-sky-400" />
        <DashboardCard label={t('severeReports')} value={severe} icon={<AlertTriangle size={18} />} trend={`3% ${t('vsLastMonth')}`} iconBg="bg-red-500/15" iconColor="text-red-400" />
        <DashboardCard label={t('inProgress')} value={inProgress} icon={<Clock size={18} />} trend={`5% ${t('vsLastMonth')}`} iconBg="bg-amber-500/15" iconColor="text-amber-400" />
        <DashboardCard label={t('resolvedReports')} value={resolved} icon={<CheckCircle2 size={18} />} trend={`9% ${t('vsLastMonth')}`} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold mb-1">{t('reportsByCategory')}</h3>
          <p className="text-muted text-xs mb-3">{t('distributionAcrossConcernTypes')}</p>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={byCategory} layout="vertical" margin={{ left: 20 }}>
              <XAxis type="number" stroke={AXIS_COLOR} fontSize={11} />
              <YAxis type="category" dataKey="category" stroke={AXIS_COLOR} fontSize={11} width={90} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" fill="#008363" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold mb-1">{t('damageSeverityDistribution')}</h3>
          <p className="text-muted text-xs mb-3">{t('bySeverityLevel')}</p>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={bySeverity} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85}>
                {bySeverity.map((d) => <Cell key={d.key} fill={SEV_COLORS[d.key]} />)}
              </Pie>
              <Legend />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-bg-card border border-border rounded-2xl p-5 mb-6">
        <h3 className="font-semibold mb-1">{t('monthlySubmissions')}</h3>
        <p className="text-muted text-xs mb-3">{t('reportsOverTheYear')}</p>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={localizedMonthlyTrends}>
            <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
            <XAxis dataKey="month" stroke={AXIS_COLOR} fontSize={11} />
            <YAxis stroke={AXIS_COLOR} fontSize={11} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Line type="monotone" dataKey="reports" stroke="#008363" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div>
          <h3 className="font-semibold mb-3">{t('recentSevereReports')}</h3>
          <div className="space-y-4">
            {severeReports.map((r) => <ReportCard key={r.id} report={r} />)}
            {severeReports.length === 0 && <p className="text-muted text-sm">{t('noSevereReports')}</p>}
          </div>
        </div>
        <div className="space-y-6">
          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><AlertTriangle size={16} className="text-red-400"/> {t('anomalyAlerts')}</h3>
            <div className="space-y-2">
              {anomalies.map((r) => (
                <button key={r.id} onClick={() => navigate(`/reports/${r.id}`)} className="w-full text-left flex items-center justify-between text-sm bg-bg-soft rounded-xl px-3 py-2 hover:bg-border/40">
                  <span>{r.id} — {r.title}</span>
                  <span className="text-red-400 text-xs">{t('flagged')}</span>
                </button>
              ))}
              {anomalies.length === 0 && <p className="text-muted text-sm">{t('noAnomaliesDetected')}</p>}
            </div>
          </div>
          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><Copy size={16} className="text-pink-400"/> {t('possibleDuplicateReports')}</h3>
            <div className="space-y-2">
              {duplicates.map((r) => (
                <button key={r.id} onClick={() => navigate(`/reports/${r.id}`)} className="w-full text-left flex items-center justify-between text-sm bg-bg-soft rounded-xl px-3 py-2 hover:bg-border/40">
                  <span>{r.id} — {r.title}</span>
                  <span className="text-pink-400 text-xs">{t('duplicateOf')} {r.duplicateOf}</span>
                </button>
              ))}
              {duplicates.length === 0 && <p className="text-muted text-sm">{t('noPossibleDuplicates')}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
