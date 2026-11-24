import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Calendar, ChevronRight } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import SeverityBadge from './SeverityBadge.jsx';
import { reportLocation } from './ReportCard.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import { formatDate } from '../lib/format';

// Compact card for the admin dashboard's Recent Reports grid. The whole card is one link,
// so keyboard users get a single tab stop per report.
export default function RecentReportCard({ report }) {
  const { t, lang } = useLanguage();
  const location = reportLocation(report, t);

  return (
    <Link
      to={`/reports/${report.id}`}
      className="card group flex h-full flex-col gap-3 p-5 transition hover:border-brand-500/60"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-sm text-muted">{report.id}</span>
        <SeverityBadge severity={report.severity} />
      </div>
      <div>
        <StatusBadge status={report.status} />
      </div>
      <h3 className="truncate text-lg font-semibold text-ink" title={report.title}>{report.title}</h3>
      <div className="space-y-1.5 text-sm text-muted">
        {location && (
          <p className="flex items-start gap-2">
            <Building2 size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span className="min-w-0 [overflow-wrap:anywhere]">{location}</span>
          </p>
        )}
        <p className="flex items-center gap-2">
          <Calendar size={16} aria-hidden="true" className="shrink-0" />
          <time dateTime={report.createdAt || report.date}>{formatDate(report.date, lang)}</time>
        </p>
      </div>
      <div className="mt-auto flex items-end justify-between gap-3 pt-1">
        <span className="min-w-0 text-sm text-muted">{translateOption(report.category, t)}</span>
        <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-accent group-hover:underline">
          {t('viewDetails')} <ChevronRight size={16} aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
