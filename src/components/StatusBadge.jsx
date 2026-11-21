import React from 'react';
import { STATUS_COLOR } from '../lib/mockData';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';

export default function StatusBadge({ status }) {
  const { t } = useLanguage();
  const c = STATUS_COLOR[status] || { bg: 'bg-slate-500/15', text: 'text-muted' };
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border border-transparent px-2.5 py-0.5 text-xs font-medium ${c.bg} ${c.text}`}>
      <span className="sr-only">{t('status')}: </span>
      {translateOption(status, t)}
    </span>
  );
}
