import React from 'react';
import { STATUSES, normalizeStatus } from '../lib/mockData';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';

// The status stripe along the bottom of a report tag (Under Review → In Progress → Resolved).
// Same stages as Timeline.jsx; screen readers get one sentence instead of the visual stripe.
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
      <ol aria-hidden="true" className="grid grid-cols-3 gap-1">
        {STATUSES.map((stage, index) => (
          <li key={stage} className="min-w-0">
            <span className={`block h-2 rounded-[2px] ${index <= currentIndex ? 'bg-brand-600' : 'bg-border'}`} />
            <span className={`mt-1 block truncate font-display text-xs ${index === currentIndex ? 'font-semibold text-ink' : 'text-muted'}`}>
              {translateOption(stage, t)}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
