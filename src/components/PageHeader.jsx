import React from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function PageHeader({ title, subtitle, action }) {
  const { t } = useLanguage();
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="muted-label mb-2">{t('overview')}</p>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
