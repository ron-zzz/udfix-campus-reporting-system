import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid } from 'recharts';
import { TrendingUp, TrendingDown } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { BUILDINGS, MONTHLY_TRENDS, normalizeSeverity } from '../lib/mockData';

const SEV_COLORS = { Severe: '#e66b68', Moderate: '#d99a25', Mild: '#008363' };
const CAT_COLORS = ['#008363', '#3a9f7e', '#76baa0', '#a8d2bf', '#bd8a4e'];
const AXIS_COLOR = 'var(--muted-color)';
const GRID_COLOR = 'var(--border-color)';
const TOOLTIP_STYLE = { background: 'var(--surface-color)', border: '1px solid var(--border-color)', borderRadius: 8, color: 'var(--ink-color)' };

export default function Analytics() {
  const { reports } = useReports();

  const byBuilding = useMemo(
    () => BUILDINGS.map((b) => ({ name: b.split(' ')[0], count: reports.filter((r) => r.building === b).length })).sort((a, b) => b.count - a.count).slice(0, 5),
    [reports]
  );

  const byCategoryTop = useMemo(() => {
    const map = {};
    reports.forEach((r) => { map[r.category] = (map[r.category] || 0) + 1; });
    return Object.entries(map).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5);
  }, [reports]);

  const bySeverity = useMemo(
    () => ['Severe', 'Moderate', 'Mild'].map((s) => ({ name: s, value: reports.filter((r) => normalizeSeverity(r.severity) === s).length })),
    [reports]
  );

  const trending = [
    { label: 'Ceiling leaks', up: true, pct: '34%' },
    { label: 'Faulty wiring', up: true, pct: '18%' },
    { label: 'Broken chairs', up: false, pct: '12%' },
    { label: 'Restroom sanitation', up: true, pct: '27%' },
    { label: 'Loose handrails', up: true, pct: '9%' },
  ];

  return (
    <div>
      <PageHeader title="Analytics" subtitle="Insights into campus-wide facility concerns." />

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold mb-1">Most Reported Buildings</h3>
          <p className="text-muted text-xs mb-3">Top 5 locations</p>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={byBuilding} layout="vertical" margin={{ left: 10 }}>
              <XAxis type="number" stroke={AXIS_COLOR} fontSize={11} />
              <YAxis type="category" dataKey="name" stroke={AXIS_COLOR} fontSize={11} width={80} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                {byBuilding.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold mb-1">Most Common Issues</h3>
          <p className="text-muted text-xs mb-3">Top concern categories</p>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={byCategoryTop}>
              <XAxis dataKey="name" stroke={AXIS_COLOR} fontSize={10} interval={0} angle={-15} textAnchor="end" height={50} />
              <YAxis stroke={AXIS_COLOR} fontSize={11} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {byCategoryTop.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold mb-1">Severity Breakdown</h3>
          <p className="text-muted text-xs mb-3">Distribution by severity</p>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={bySeverity} dataKey="value" nameKey="name" outerRadius={95} label>
                {bySeverity.map((d) => <Cell key={d.name} fill={SEV_COLORS[d.name]} />)}
              </Pie>
              <Legend />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold mb-1">Trending Campus Concerns</h3>
          <p className="text-muted text-xs mb-3">Monthly submission trend</p>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={MONTHLY_TRENDS}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
              <XAxis dataKey="month" stroke={AXIS_COLOR} fontSize={11} />
              <YAxis stroke={AXIS_COLOR} fontSize={11} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Line type="monotone" dataKey="reports" stroke="#008363" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
          <div className="mt-3 space-y-2">
            {trending.map((t) => (
              <div key={t.label} className="flex items-center justify-between text-sm">
                <span>{t.label}</span>
                <span className={`flex items-center gap-1 ${t.up ? 'text-red-400' : 'text-brand-400'}`}>
                  {t.up ? <TrendingUp size={14} /> : <TrendingDown size={14} />} {t.pct}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
