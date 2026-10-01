import React from 'react';
import { SEVERITY_COLOR } from '../lib/mockData';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';

export default function SeverityBadge({ severity }) {
  const { t } = useLanguage();
  const c = SEVERITY_COLOR[severity] || SEVERITY_COLOR.Minor;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${c.bg} ${c.text}`}>
      {translateOption(severity, t)}
    </span>
  );
}
