import React, { useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, CartesianGrid, LabelList,
} from 'recharts';
import { motion, useReducedMotion } from 'motion/react';
import { ChartSkeleton } from './Skeleton.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { slow } from '../lib/transitions';

// Chart colors come from CSS variables (index.css), so light and dark mode each get their own
// validated steps. Single-series charts use one color: bar length carries the value, not hue.
const CHART_COLORS = {
  primary: 'var(--chart-primary)',
  Mild: 'var(--chart-mild)',
  Concerning: 'var(--chart-concerning)',
  Severe: 'var(--chart-severe)',
};

// Recessive axes: no axis line, muted tick text with even-width digits.
const axisProps = {
  axisLine: false,
  tickLine: false,
  tick: { fill: 'var(--muted-color)', fontSize: 12, style: { fontVariantNumeric: 'tabular-nums' } },
};

// Solid hairline gridlines (dashed ones read as thresholds or projections).
const gridProps = { stroke: 'var(--border-color)', strokeWidth: 1 };

const truncateLabel = (value, max = 18) => (
  typeof value === 'string' && value.length > max ? `${value.slice(0, max - 1)}…` : value
);

// Recharts animates on first draw; short and eased, and off for people who ask for less motion.
function useChartAnimation() {
  const reduceMotion = useReducedMotion();
  return { isAnimationActive: !reduceMotion, animationDuration: 500, animationEasing: 'ease-out' };
}

// Tooltip: the number leads, the label follows; a short line in the series color keys it.
function ChartTooltip({ active, payload, label, valueLabel }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-xl border border-border bg-bg-card px-3 py-2 text-ink shadow-soft">
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="h-0.5 w-3 rounded-full" style={{ background: CHART_COLORS.primary }} />
        <span className="text-base font-semibold tabular-nums">{item.value}</span>
        {valueLabel && <span className="text-xs text-muted">{valueLabel}</span>}
      </div>
      <div className="mt-0.5 max-w-[14rem] text-xs text-muted">{label}</div>
    </div>
  );
}

// Card with title, loading and empty states, plus a screen-reader list of the plotted values.
export default function ChartCard({ title, subtitle, loading, loadingText, empty, emptyText, height = 240, summary, children, className = '' }) {
  return (
    <section className={`card flex flex-col p-5 ${className}`}>
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      {subtitle && <p className="mb-4 mt-1 text-xs text-muted">{subtitle}</p>}
      {loading ? (
        <div role="status">
          <span className="sr-only">{loadingText}</span>
          <ChartSkeleton height={height} />
        </div>
      ) : empty ? (
        <div style={{ height }} className="flex items-center justify-center px-6 text-center text-sm text-muted">{emptyText}</div>
      ) : (
        <>
          <div aria-hidden="true" className="flex flex-1 flex-col">{children}</div>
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

// Ranked counts with readable (horizontal) category labels. `data`: [{ label, count }], largest
// first. Each value sits at its bar's tip, so there's no number axis.
export function HorizontalBars({ data, valueLabel }) {
  const animation = useChartAnimation();
  const height = Math.max(180, data.length * 36 + 8);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 36, bottom: 0, left: 4 }}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="label" width={140} {...axisProps} tickFormatter={(value) => truncateLabel(value, 21)} />
        <Tooltip
          cursor={{ fill: 'var(--border-color)', fillOpacity: 0.25, radius: 6 }}
          content={<ChartTooltip valueLabel={valueLabel} />}
        />
        <Bar dataKey="count" name={valueLabel} fill={CHART_COLORS.primary} radius={[0, 4, 4, 0]} maxBarSize={22} activeBar={{ fillOpacity: 0.85 }} {...animation}>
          <LabelList
            dataKey="count"
            position="right"
            offset={8}
            style={{ fill: 'var(--ink-color)', fontSize: 12, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// Severity share as one slim bar split into parts, with a row per level underneath.
// `data`: [{ key: 'Mild' | 'Concerning' | 'Severe', name, value }]. Text stays in text colors;
// the dots and bar parts carry the severity color. Hovering a row highlights its part.
export function SeverityBreakdown({ data }) {
  const { t } = useLanguage();
  const [highlighted, setHighlighted] = useState(null);
  const total = data.reduce((sum, row) => sum + row.value, 0);
  const parts = data.filter((row) => row.value > 0);

  return (
    <div className="flex flex-1 flex-col justify-center gap-5">
      <p className="flex items-baseline gap-2">
        <span className="text-3xl font-semibold tracking-tight text-ink">{total}</span>
        <span className="text-sm text-muted">{t('reportsLabel')}</span>
      </p>
      <div className="flex h-2.5 gap-0.5">
        {parts.map((row, index) => (
          <motion.span
            key={row.key}
            className="h-full origin-left rounded-full transition-opacity duration-200"
            style={{
              flexGrow: row.value,
              flexBasis: 0,
              background: CHART_COLORS[row.key],
              opacity: highlighted && highlighted !== row.key ? 0.35 : 1,
            }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ ...slow, delay: index * 0.08 }}
          />
        ))}
      </div>
      <ul className="-mx-2 space-y-0.5">
        {data.map((row) => (
          <li
            key={row.key}
            onMouseEnter={() => setHighlighted(row.key)}
            onMouseLeave={() => setHighlighted(null)}
            className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-bg-soft"
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CHART_COLORS[row.key] }} />
            <span className="min-w-0 flex-1 truncate text-ink">{row.name}</span>
            <span className="font-semibold tabular-nums text-ink">{row.value}</span>
            <span className="w-11 text-right tabular-nums text-muted">
              {total ? Math.round((row.value / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// The latest month's point: a filled dot with a ring in the card color, and its value above it.
function lastPointDot(lastIndex) {
  return function LastPointDot({ cx, cy, index }) {
    if (index !== lastIndex || cx == null || cy == null) return null;
    return <circle key="last-dot" cx={cx} cy={cy} r={4.5} fill={CHART_COLORS.primary} stroke="var(--surface-color)" strokeWidth={2} />;
  };
}

function lastPointLabel(lastIndex) {
  return function LastPointLabel({ x, y, value, index }) {
    if (index !== lastIndex || x == null || y == null) return null;
    return (
      <text x={x} y={y - 12} textAnchor="middle" fill="var(--ink-color)" fontSize={12} fontWeight={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </text>
    );
  };
}

// Reports per month: a 2px line over a light wash, with only the latest month marked.
// `data`: [{ month, reports }].
export function MonthlyLine({ data, valueLabel, height = 220 }) {
  const animation = useChartAnimation();
  const lastIndex = data.length - 1;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 22, right: 20, bottom: 0, left: -12 }}>
        <CartesianGrid vertical={false} {...gridProps} />
        <XAxis dataKey="month" {...axisProps} tickMargin={8} />
        <YAxis allowDecimals={false} width={36} {...axisProps} />
        <Tooltip
          cursor={{ stroke: 'var(--muted-color)', strokeWidth: 1 }}
          content={<ChartTooltip valueLabel={valueLabel} />}
        />
        <Area
          type="monotone"
          dataKey="reports"
          name={valueLabel}
          stroke={CHART_COLORS.primary}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          fill={CHART_COLORS.primary}
          fillOpacity={0.1}
          dot={lastPointDot(lastIndex)}
          activeDot={{ r: 5, fill: CHART_COLORS.primary, stroke: 'var(--surface-color)', strokeWidth: 2 }}
          {...animation}
        >
          <LabelList dataKey="reports" content={lastPointLabel(lastIndex)} />
        </Area>
      </AreaChart>
    </ResponsiveContainer>
  );
}
