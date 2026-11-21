import React from 'react';

// Grey placeholder shapes shown in the page's own layout while data loads, so nothing jumps when it
// arrives. Shapes are hidden from screen readers; each group announces one loading label instead.
// The global reduced-motion rule in index.css stops the pulse for people who turn motion off.

export function Skeleton({ className = '', style }) {
  return <span aria-hidden="true" style={style} className={`block animate-pulse rounded-lg bg-border/60 ${className}`} />;
}

export function SkeletonGroup({ label, className = '', children }) {
  return (
    <div role="status" className={className}>
      {label && <span className="sr-only">{label}</span>}
      {children}
    </div>
  );
}

const repeat = (count, render) => Array.from({ length: count }, (_, index) => render(index));

export function ReportCardSkeleton() {
  return (
    <div aria-hidden="true" className="card flex flex-col gap-3 p-5">
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-20 rounded-full" />
        <Skeleton className="h-4 w-16 rounded-full" />
      </div>
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <div className="flex justify-end">
        <Skeleton className="h-8 w-28" />
      </div>
    </div>
  );
}

// A list or grid of report cards (Report Tracking, dashboards).
export function ReportListSkeleton({ count = 4, label, className = 'grid gap-4 sm:grid-cols-2' }) {
  return (
    <SkeletonGroup label={label} className={className}>
      {repeat(count, (index) => <ReportCardSkeleton key={index} />)}
    </SkeletonGroup>
  );
}

// Rows shaped like the Case Management table (and its phone cards).
export function TableSkeleton({ rows = 6, label }) {
  return (
    <SkeletonGroup label={label} className="card divide-y divide-border">
      {repeat(rows, (index) => (
        <div key={index} aria-hidden="true" className="flex items-center gap-4 p-4">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-4 w-2/3" />
          </div>
          <Skeleton className="hidden h-4 w-24 md:block" />
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-8 w-20" />
        </div>
      ))}
    </SkeletonGroup>
  );
}

// Icon + text rows (notifications).
export function ListItemSkeleton({ count = 4, label }) {
  return (
    <SkeletonGroup label={label} className="flex flex-col gap-3">
      {repeat(count, (index) => (
        <div key={index} aria-hidden="true" className="card flex items-start gap-3 p-4">
          <Skeleton className="h-9 w-9 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      ))}
    </SkeletonGroup>
  );
}

const BAR_HEIGHTS = [62, 88, 46, 74, 38, 56];

// Bars in the chart's own height, for ChartCard's loading state.
export function ChartSkeleton({ height = 240 }) {
  return (
    <div aria-hidden="true" style={{ height }} className="flex items-end gap-3 px-2 pb-2">
      {BAR_HEIGHTS.map((value) => <Skeleton key={value} className="flex-1 rounded-md" style={{ height: `${value}%` }} />)}
    </div>
  );
}

// First load of a report's page: header, main column and side panel.
export function DetailsSkeleton({ label }) {
  return (
    <SkeletonGroup label={label} className="space-y-6">
      <div aria-hidden="true" className="space-y-3">
        <Skeleton className="h-4 w-20" />
        <div className="flex gap-2">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <Skeleton className="h-8 w-2/3" />
      </div>
      <div aria-hidden="true" className="grid gap-6 lg:grid-cols-3">
        <div className="card space-y-3 p-5 lg:col-span-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-3/4" />
          <div className="grid gap-4 pt-2 sm:grid-cols-2">
            {repeat(4, (index) => <Skeleton key={index} className="h-10" />)}
          </div>
        </div>
        <div className="card space-y-3 p-5">
          <Skeleton className="h-5 w-32" />
          {repeat(3, (index) => <Skeleton key={index} className="h-10" />)}
        </div>
      </div>
    </SkeletonGroup>
  );
}
