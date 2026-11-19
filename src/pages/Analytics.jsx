import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid } from 'recharts';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { normalizeSeverity } from '../lib/mockData';
import { translateOption, useLanguage } from '../context/LanguageContext.jsx';

const SEV_COLORS = { Severe: '#e66b68', Concerning: '#d99a25', Mild: '#008363' };
const CAT_COLORS = ['#008363', '#3a9f7e', '#76baa0', '#a8d2bf', '#bd8a4e'];
const AXIS_COLOR = 'var(--muted-color)';
const GRID_COLOR = 'var(--border-color)';
const TOOLTIP_STYLE = { background: 'var(--surface-color)', border: '1px solid var(--border-color)', borderRadius: 8, color: 'var(--ink-color)' };

function reportMonthKey(date) {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(year, monthIndex) {
  return new Date(Date.UTC(year, monthIndex, 1))
    .toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
}

function labelMonthKey(key) {
  const [year, month] = key.split('-').map(Number);
  return monthLabel(year, month - 1);
}

export default function Analytics() {
  const { reports, isLoading } = useReports();
  const { t } = useLanguage();

  const byZone = useMemo(
    () => Object.entries(reports.reduce((counts, report) => {
      const zone = report.zone?.trim();
      if (zone) counts[zone] = (counts[zone] || 0) + 1;
      return counts;
    }, {}))
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 5),
    [reports]
  );

  const byCategoryTop = useMemo(() => {
    const map = {};
    reports.forEach((r) => { map[r.category] = (map[r.category] || 0) + 1; });
    return Object.entries(map).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5);
  }, [reports]);

  const bySeverity = useMemo(
    () => ['Severe', 'Concerning', 'Mild'].map((s) => ({ name: s, value: reports.filter((r) => normalizeSeverity(r.severity) === s).length })),
    [reports]
  );

  const { monthlyTrends, trending, trendMonths } = useMemo(() => {
    const datedReports = reports
      .map((report) => ({ ...report, monthKey: reportMonthKey(report.date) }))
      .filter((report) => report.monthKey && report.category);
    const countsByMonth = datedReports.reduce((counts, report) => {
      counts[report.monthKey] ||= {};
      counts[report.monthKey][report.category] = (counts[report.monthKey][report.category] || 0) + 1;
      return counts;
    }, {});
    const monthsWithReports = Object.keys(countsByMonth).sort();
    const latestMonthKey = monthsWithReports[monthsWithReports.length - 1];
    const latestParts = latestMonthKey?.split('-').map(Number);
    const monthlyTrends = latestParts
      ? Array.from({ length: 9 }, (_, index) => {
        const monthDate = new Date(Date.UTC(latestParts[0], latestParts[1] - 1 - (8 - index), 1));
        const key = `${monthDate.getUTCFullYear()}-${String(monthDate.getUTCMonth() + 1).padStart(2, '0')}`;
        return {
          month: monthLabel(monthDate.getUTCFullYear(), monthDate.getUTCMonth()),
          reports: reports.filter((report) => reportMonthKey(report.date) === key).length,
        };
      })
      : [];
    const previousMonthKey = monthsWithReports.length > 1 ? monthsWithReports[monthsWithReports.length - 2] : null;
    const currentCounts = latestMonthKey ? countsByMonth[latestMonthKey] : {};
    const previousCounts = previousMonthKey ? countsByMonth[previousMonthKey] : {};
    const trending = [...new Set([...Object.keys(currentCounts), ...Object.keys(previousCounts)])]
      .map((category) => {
        const current = currentCounts[category] || 0;
        const previous = previousCounts[category] || 0;
        return {
          category,
          current,
          previous,
          change: previous ? Math.round(((current - previous) / previous) * 100) : null,
        };
      })
      .sort((a, b) => b.current - a.current || b.previous - a.previous || a.category.localeCompare(b.category))
      .slice(0, 5);

    return {
      monthlyTrends,
      trending,
      trendMonths: { current: latestMonthKey, previous: previousMonthKey },
    };
  }, [reports]);

  return (
    <div>
      <PageHeader title="Analytics" subtitle="Insights into campus-wide facility concerns." />

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold mb-1">Most Reported Zones</h3>
          <p className="text-muted text-xs mb-3">Top 5 zones by saved report count</p>
          {isLoading ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-muted">Loading report data...</div>
          ) : byZone.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-muted">No saved reports have a zone yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={byZone} layout="vertical" margin={{ left: 10 }}>
                <XAxis type="number" allowDecimals={false} stroke={AXIS_COLOR} fontSize={11} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tickFormatter={(zone) => translateOption(zone, t)}
                  stroke={AXIS_COLOR}
                  fontSize={11}
                  width={110}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value) => [value, 'Reports']}
                  labelFormatter={(zone) => translateOption(zone, t)}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {byZone.map((zone, i) => <Cell key={zone.name} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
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
          <p className="text-muted text-xs mb-3">Monthly submissions and category changes from saved reports</p>
          {isLoading ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-muted">Loading report data...</div>
          ) : monthlyTrends.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-muted">No dated reports available for trends.</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                  <XAxis dataKey="month" stroke={AXIS_COLOR} fontSize={11} />
                  <YAxis allowDecimals={false} stroke={AXIS_COLOR} fontSize={11} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Line type="monotone" dataKey="reports" name="Reports" stroke="#008363" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
              <div className="mt-3 space-y-2">
                <p className="text-muted text-xs">
                  {trendMonths.previous
                    ? `Categories: ${labelMonthKey(trendMonths.previous)} vs ${labelMonthKey(trendMonths.current)}`
                    : `Categories: latest month with reports (${labelMonthKey(trendMonths.current)})`}
                </p>
                {trending.length === 0 ? (
                  <p className="text-sm text-muted">No report categories available for this period.</p>
                ) : trending.map((item) => {
                  const Icon = item.change === null ? Minus : item.change > 0 ? TrendingUp : item.change < 0 ? TrendingDown : Minus;
                  const color = item.change > 0 ? 'text-red-400' : item.change < 0 ? 'text-brand-400' : 'text-muted';
                  const changeLabel = item.change === null ? 'New' : `${item.change > 0 ? '+' : ''}${item.change}%`;
                  return (
                    <div key={item.category} className="flex items-center justify-between gap-3 text-sm">
                      <span>{translateOption(item.category, t)}</span>
                      <span className={`flex shrink-0 items-center gap-1 ${color}`}>
                        <Icon size={14} /> {changeLabel} · {item.current} reports
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
