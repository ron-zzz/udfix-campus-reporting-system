import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

// First, last, and the pages around the current one, with gaps in between: 1 … 4 5 6 … 12
function pageItems(page, totalPages) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
  const pages = [...new Set([1, totalPages, page - 1, page, page + 1])]
    .filter((value) => value >= 1 && value <= totalPages)
    .sort((a, b) => a - b);
  const items = [];
  pages.forEach((value, index) => {
    if (index > 0 && value - pages[index - 1] > 1) items.push(`gap-${value}`);
    items.push(value);
  });
  return items;
}

export default function Pagination({ page, totalPages, onChange }) {
  const { t } = useLanguage();
  if (totalPages <= 1) return null;

  const go = (value) => {
    onChange(value);
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <nav aria-label={t('pagination')} className="mt-6 flex flex-wrap items-center justify-center gap-1.5">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => go(page - 1)}
        aria-label={t('previousPage')}
        className="rounded-lg border border-border p-2 transition hover:bg-bg-soft disabled:opacity-40"
      >
        <ChevronLeft size={16} aria-hidden="true" />
      </button>
      {pageItems(page, totalPages).map((item) => (
        typeof item === 'string' ? (
          <span key={item} className="px-1 text-sm text-muted" aria-hidden="true">…</span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => go(item)}
            aria-label={t('pageNumber', { page: item })}
            aria-current={item === page ? 'page' : undefined}
            className={`h-9 min-w-[2.25rem] rounded-lg px-2 text-sm transition ${
              item === page ? 'bg-brand-600 font-semibold text-white' : 'border border-border hover:bg-bg-soft'
            }`}
          >
            {item}
          </button>
        )
      ))}
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => go(page + 1)}
        aria-label={t('nextPage')}
        className="rounded-lg border border-border p-2 transition hover:bg-bg-soft disabled:opacity-40"
      >
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}
