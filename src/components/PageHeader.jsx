import React from 'react';
import useDocumentTitle from '../lib/useDocumentTitle';

// `documentTitle` names the browser tab when the visible title is personal or long
// (e.g. "Welcome back, Juan" → "Dashboard").
export default function PageHeader({ title, subtitle, action, eyebrow, documentTitle }) {
  useDocumentTitle(documentTitle ?? title);
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="muted-label mb-2">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}
