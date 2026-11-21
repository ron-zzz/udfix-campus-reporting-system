import React from 'react';
import { FilterX, ShieldAlert } from 'lucide-react';
import { TextSearch, Select, SortSelect } from './Filters.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { CATEGORIES, STATUS_FILTER_OPTIONS, SEVERITIES } from '../lib/mockData';

// One filter bar for Report Tracking and Case Management.
export default function ReportFilters({ filters, onChange, onClear, hasActiveFilters, resultCount, showReviewToggle = false }) {
  const { t } = useLanguage();

  return (
    <section aria-label={t('filters')} className="card mb-6 space-y-4 p-4 sm:p-5">
      <TextSearch
        value={filters.q}
        onChange={(value) => onChange('q', value)}
        label={t('searchReports')}
        placeholder={t('searchReportsPlaceholder')}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Select label={t('category')} value={filters.category} onChange={(value) => onChange('category', value)} options={CATEGORIES} />
        <Select label={t('status')} value={filters.status} onChange={(value) => onChange('status', value)} options={STATUS_FILTER_OPTIONS} />
        <Select label={t('severity')} value={filters.severity} onChange={(value) => onChange('severity', value)} options={SEVERITIES} />
        <SortSelect
          value={filters.sort}
          onChange={(value) => onChange('sort', value)}
          options={[
            { value: 'newest', label: t('sortNewest') },
            { value: 'oldest', label: t('sortOldest') },
            { value: 'severity', label: t('sortSeverity') },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <p className="text-sm text-muted" aria-live="polite">
          {resultCount === 1 ? t('reportsFoundOne') : t('reportsFoundMany', { count: resultCount })}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {hasActiveFilters && (
            <button type="button" onClick={onClear} className="btn btn-ghost btn-sm">
              <FilterX size={14} aria-hidden="true" /> {t('clearFilters')}
            </button>
          )}
          {showReviewToggle && (
            <button
              type="button"
              aria-pressed={filters.review}
              onClick={() => onChange('review', !filters.review)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition ${
                filters.review
                  ? 'border-amber-500/50 bg-amber-500/10 text-warning'
                  : 'border-border text-muted hover:bg-bg-soft hover:text-ink'
              }`}
            >
              <ShieldAlert size={15} aria-hidden="true" />
              {t('needsReviewOnly')}
              <span aria-hidden="true" className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${filters.review ? 'bg-amber-500' : 'bg-muted/80'}`}>
                <span className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${filters.review ? 'translate-x-4' : ''}`} />
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
