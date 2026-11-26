import React from 'react';
import { STATUS_COLOR } from '../lib/mockData';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';

// Shaped like a small tag (squared corners, a punched hole), so it never looks like the round
// severity badge next to it.
export default function StatusBadge({ status }) {
  const { t } = useLanguage();
  const c = STATUS_COLOR[status] || { bg: 'bg-transparent', border: 'border-control', text: 'text-muted' };
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold ${c.bg} ${c.border} ${c.text}`}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full border border-current" />
      <span className="sr-only">{t('status')}: </span>
      {translateOption(status, t)}
    </span>
  );
}
