import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { reviewSummary } from '../lib/review';

// Safety-yellow badge for reports pending staff review. Staff see "Needs review"; the reporter
// sees the neutral "Being verified".
export default function ReviewBadge({ audience = 'staff', className = '' }) {
  const { t } = useLanguage();
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-signal px-2 py-0.5 text-xs font-semibold text-signal-ink ${className}`}>
      <ShieldAlert size={12} aria-hidden="true" />
      {audience === 'student' ? t('reviewBadgeStudent') : t('needsReview')}
    </span>
  );
}

// The main review reason ("+N more" when there are several), cut to `lines` lines. Staff only.
export function ReviewReason({ report, className = '', lines = 1 }) {
  const { t } = useLanguage();
  const summary = reviewSummary(report, t);
  if (!summary) return null;
  return (
    <p className={`${lines > 1 ? 'line-clamp-2' : 'truncate'} text-xs text-warning ${className}`} title={summary.text}>
      {summary.text}
      {summary.extra > 0 && <span className="ml-1 font-semibold">{t('moreReasons', { count: summary.extra })}</span>}
    </p>
  );
}
