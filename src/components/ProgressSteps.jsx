import React from 'react';
import { STATUSES, normalizeStatus } from '../lib/mockData';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';

// Compact 3-step progress bar (Under Review → In Progress → Resolved) for report cards. Same stages
// as Timeline.jsx; screen readers get one sentence instead of the visual bar.
export default function ProgressSteps({ status, className = '' }) {
  const { t } = useLanguage();
  const currentIndex = Math.max(0, STATUSES.indexOf(normalizeStatus(status)));

  return (
    <div className={className}>
      <p className="sr-only">
        {t('progressSummary', {
          status: translateOption(STATUSES[currentIndex], t),
          current: currentIndex + 1,
          total: STATUSES.length,
        })}
      </p>
      <ol aria-hidden="true" className="grid grid-cols-3 gap-1.5">
        {STATUSES.map((stage, index) => (
          <li key={stage} className="min-w-0">
            <span className={`block h-1.5 rounded-full ${index <= currentIndex ? 'bg-brand-600' : 'bg-border'}`} />
            <span className={`mt-1 block truncate text-[11px] ${index === currentIndex ? 'font-semibold text-ink' : 'text-muted'}`}>
              {translateOption(stage, t)}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
