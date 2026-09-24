import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid } from 'recharts';
import { TrendingUp, TrendingDown } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { BUILDINGS, MONTHLY_TRENDS } from '../lib/mockData';

const SEV_COLORS = { Critical: '#f87171', Major: '#fbbf24', Moderate: '#38bdf8', Minor: '#4ade80' };
const CAT_COLORS = ['#4ade80', '#fbbf24', '#38bdf8', '#a78bfa', '#f472b6'];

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
    () => ['Critical', 'Major', 'Moderate', 'Minor'].map((s) => ({ name: s, value: reports.filter((r) => r.severity === s).length })),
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
              <XAxis type="number" stroke="#8fb3a0" fontSize={11} />
              <YAxis type="category" dataKey="name" stroke="#8fb3a0" fontSize={11} width={80} />
              <Tooltip contentStyle={{ background: '#0f1f17', border: '1px solid #1e3a2a', borderRadius: 8 }} />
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
              <XAxis dataKey="name" stroke="#8fb3a0" fontSize={10} interval={0} angle={-15} textAnchor="end" height={50} />
              <YAxis stroke="#8fb3a0" fontSize={11} />
              <Tooltip contentStyle={{ background: '#0f1f17', border: '1px solid #1e3a2a', borderRadius: 8 }} />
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
              <Tooltip contentStyle={{ background: '#0f1f17', border: '1px solid #1e3a2a', borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold mb-1">Trending Campus Concerns</h3>
          <p className="text-muted text-xs mb-3">Monthly submission trend</p>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={MONTHLY_TRENDS}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e3a2a" />
              <XAxis dataKey="month" stroke="#8fb3a0" fontSize={11} />
              <YAxis stroke="#8fb3a0" fontSize={11} />
              <Tooltip contentStyle={{ background: '#0f1f17', border: '1px solid #1e3a2a', borderRadius: 8 }} />
              <Line type="monotone" dataKey="reports" stroke="#22c55e" strokeWidth={2} dot={{ r: 3 }} />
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
