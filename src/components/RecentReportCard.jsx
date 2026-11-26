import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Calendar } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import SeverityBadge from './SeverityBadge.jsx';
import { reportLocation, TagStub } from './ReportCard.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import { formatDate } from '../lib/format';

// Compact repair tag for the admin dashboard's Recent Reports grid. The whole tag is one link,
// so keyboard users get a single tab stop per report.
export default function RecentReportCard({ report }) {
  const { t, lang } = useLanguage();
  const location = reportLocation(report, t);

  return (
    <Link to={`/reports/${report.id}`} className="tag group h-full transition-colors hover:border-brand-500/60">
      <TagStub id={report.id} small />
      <div className="flex min-w-0 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <span className="report-no text-sm text-muted">{report.id}</span>
          <SeverityBadge severity={report.severity} />
        </div>
        <div>
          <StatusBadge status={report.status} />
        </div>
        <h3 className="truncate text-lg font-semibold text-ink group-hover:underline" title={report.title}>{report.title}</h3>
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
        <p className="mt-auto pt-1 text-sm text-muted">{translateOption(report.category, t)}</p>
      </div>
    </Link>
  );
}
