import React from 'react';
import { normalizeSeverity, SEVERITY_COLOR } from '../lib/mockData';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';

// Outlined with a dot, so it never looks like the filled status badge next to it.
export default function SeverityBadge({ severity }) {
  const { t } = useLanguage();
  const normalizedSeverity = normalizeSeverity(severity);
  const c = SEVERITY_COLOR[normalizedSeverity];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${c.border} ${c.text}`}>
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
      <span className="sr-only">{t('severity')}: </span>
      {translateOption(normalizedSeverity, t)}
    </span>
  );
}
