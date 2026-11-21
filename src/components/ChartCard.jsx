import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid,
} from 'recharts';
import { Spinner } from './Spinner.jsx';

// Chart colors come from CSS variables (index.css), so light and dark mode each get their own
// validated steps. Single-series charts use one color: bar length carries the value, not hue.
export const CHART_COLORS = {
  primary: 'var(--chart-primary)',
  Mild: 'var(--chart-mild)',
  Concerning: 'var(--chart-concerning)',
  Severe: 'var(--chart-severe)',
};

// Recessive axes: a faint axis line and muted tick text.
export const axisProps = {
  stroke: 'var(--border-color)',
  tick: { fill: 'var(--muted-color)', fontSize: 11 },
  tickLine: false,
};

const tooltipBase = {
  contentStyle: {
    background: 'var(--surface-color)',
    border: '1px solid var(--border-color)',
    borderRadius: 12,
    color: 'var(--ink-color)',
    fontSize: 12,
  },
  itemStyle: { color: 'var(--ink-color)' },
  labelStyle: { color: 'var(--ink-color)', fontWeight: 600 },
};

export const barTooltipProps = { ...tooltipBase, cursor: { fill: 'var(--border-color)', fillOpacity: 0.35 } };
export const lineTooltipProps = { ...tooltipBase, cursor: { stroke: 'var(--border-color)', strokeWidth: 1 } };

// Legend text stays in ink color; the colored swatch beside it carries the series identity.
export const legendFormatter = (value) => <span style={{ color: 'var(--ink-color)' }}>{value}</span>;

export const truncateLabel = (value, max = 18) => (
  typeof value === 'string' && value.length > max ? `${value.slice(0, max - 1)}…` : value
);

// Card with title, loading and empty states, plus a screen-reader list of the plotted values.
export default function ChartCard({ title, subtitle, loading, loadingText, empty, emptyText, height = 240, summary, children, className = '' }) {
  return (
    <section className={`card p-5 ${className}`}>
      <h2 className="font-semibold">{title}</h2>
      {subtitle && <p className="mb-3 mt-1 text-xs text-muted">{subtitle}</p>}
      {loading ? (
        <div role="status" style={{ height }} className="flex items-center justify-center gap-2 text-sm text-muted">
          <Spinner className="text-accent" /> {loadingText}
        </div>
      ) : empty ? (
        <div style={{ height }} className="flex items-center justify-center px-6 text-center text-sm text-muted">{emptyText}</div>
      ) : (
        <>
          <div aria-hidden="true">{children}</div>
          {summary?.length > 0 && (
            <ul className="sr-only">
              {summary.map((row) => <li key={row.label}>{row.label}: {row.value}</li>)}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

// Ranked counts with readable (horizontal) category labels. `data`: [{ label, count }].
export function HorizontalBars({ data, valueLabel }) {
  const height = Math.max(200, data.length * 36 + 24);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 4 }}>
        <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="var(--border-color)" />
        <XAxis type="number" allowDecimals={false} {...axisProps} />
        <YAxis type="category" dataKey="label" width={140} {...axisProps} tickFormatter={(value) => truncateLabel(value, 21)} />
        <Tooltip {...barTooltipProps} formatter={(value) => [value, valueLabel]} />
        <Bar dataKey="count" name={valueLabel} fill={CHART_COLORS.primary} radius={[0, 4, 4, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}

// Severity share. `data`: [{ key: 'Mild' | 'Concerning' | 'Severe', name, value }]. Empty slices are left out.
export function SeverityDonut({ data }) {
  const slices = data.filter((slice) => slice.value > 0);
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={slices}
          dataKey="value"
          nameKey="name"
          innerRadius={58}
          outerRadius={88}
          stroke="var(--surface-color)"
          strokeWidth={2}
          label={{ fill: 'var(--ink-color)', fontSize: 12 }}
          labelLine={{ stroke: 'var(--border-color)' }}
        >
          {slices.map((slice) => <Cell key={slice.key} fill={CHART_COLORS[slice.key]} />)}
        </Pie>
        <Legend formatter={legendFormatter} iconType="circle" />
        <Tooltip {...tooltipBase} />
      </PieChart>
    </ResponsiveContainer>
  );
}

// Reports per month. `data`: [{ month, reports }].
export function MonthlyLine({ data, valueLabel, height = 220 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: -8 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border-color)" />
        <XAxis dataKey="month" {...axisProps} />
        <YAxis allowDecimals={false} width={36} {...axisProps} />
        <Tooltip {...lineTooltipProps} formatter={(value) => [value, valueLabel]} />
        <Line
          type="monotone"
          dataKey="reports"
          name={valueLabel}
          stroke={CHART_COLORS.primary}
          strokeWidth={2}
          dot={{ r: 4, fill: CHART_COLORS.primary, stroke: 'var(--surface-color)', strokeWidth: 2 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
