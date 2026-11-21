import React from 'react';
import { Check } from 'lucide-react';
import { STATUSES, normalizeStatus } from '../lib/mockData';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import { formatDateTime } from '../lib/format';

// The three stages of a report, each marked done, current or upcoming, with the date and time it was reached.
export default function Timeline({ events = [], status }) {
  const { t, lang } = useLanguage();
  const currentIndex = Math.max(0, STATUSES.indexOf(normalizeStatus(status)));
  const lastIndex = STATUSES.length - 1;

  const reachedOn = (stage) => {
    const matches = events.filter((event) => normalizeStatus(event.status) === stage);
    const last = matches[matches.length - 1];
    return last ? (last.createdAt || last.date) : null;
  };

  return (
    <ol className="flex flex-col">
      {STATUSES.map((stage, index) => {
        const state = index < currentIndex || (index === currentIndex && index === lastIndex)
          ? 'done'
          : index === currentIndex ? 'current' : 'upcoming';
        const date = reachedOn(stage);
        return (
          <li key={stage} className="flex gap-3" aria-current={state === 'current' ? 'step' : undefined}>
            <div className="flex flex-col items-center">
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                  state === 'done'
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : state === 'current'
                      ? 'border-brand-600 bg-bg-card'
                      : 'border-border bg-bg-card'
                }`}
              >
                {state === 'done'
                  ? <Check size={14} />
                  : <span className={`h-2 w-2 rounded-full ${state === 'current' ? 'bg-brand-600' : 'bg-border'}`} />}
              </span>
              {index < lastIndex && (
                <span aria-hidden="true" className={`my-1 w-0.5 flex-1 ${index < currentIndex ? 'bg-brand-600' : 'bg-border'}`} />
              )}
            </div>
            <div className={index < lastIndex ? 'pb-6' : ''}>
              <div className={`font-medium ${state === 'upcoming' ? 'text-muted' : 'text-ink'}`}>
                {translateOption(stage, t)}
                <span className="sr-only"> ({t(state === 'done' ? 'timelineDone' : state === 'current' ? 'timelineCurrent' : 'timelineUpcoming')})</span>
              </div>
              <div className="text-sm text-muted">
                {date
                  ? <time dateTime={date}>{formatDateTime(date, lang)}</time>
                  : state === 'upcoming' ? t('timelineNotYet') : '—'}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
