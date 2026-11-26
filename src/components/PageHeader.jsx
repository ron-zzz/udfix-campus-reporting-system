import React from 'react';
import useDocumentTitle from '../lib/useDocumentTitle';

// `documentTitle` names the browser tab when the visible title is personal or long
// (e.g. "Welcome back, Juan" → "Dashboard").
export default function PageHeader({ title, subtitle, action, documentTitle }) {
  useDocumentTitle(documentTitle ?? title);

  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}
