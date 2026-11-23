import React, { useId, useState } from 'react';
import { FilterX, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import { TextSearch, Select, SortSelect } from './Filters.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { CATEGORIES, STATUS_FILTER_OPTIONS, SEVERITIES } from '../lib/mockData';

// One filter bar for Report Tracking and Case Management. On phones the dropdowns fold away
// behind a "Filters" button (with a count of the ones in use), so reports show up sooner.
export default function ReportFilters({ filters, onChange, onClear, hasActiveFilters, resultCount, showReviewToggle = false }) {
  const { t } = useLanguage();
  const dropdownsId = useId();
  const [showDropdowns, setShowDropdowns] = useState(false);
  const dropdownsInUse = ['category', 'status', 'severity'].filter((key) => filters[key] !== 'All').length;

  return (
    <section aria-label={t('filters')} className="card mb-6 space-y-4 p-4 sm:p-5">
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <TextSearch
            value={filters.q}
            onChange={(value) => onChange('q', value)}
            label={t('searchReports')}
            placeholder={t('searchReportsPlaceholder')}
          />
        </div>
        <button
          type="button"
          onClick={() => setShowDropdowns((value) => !value)}
          aria-expanded={showDropdowns}
          aria-controls={dropdownsId}
          className={`btn shrink-0 border px-3 sm:hidden ${showDropdowns ? 'border-brand-500 bg-brand-500/10 text-accent' : 'border-control bg-bg-card text-ink'}`}
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          {t('filtersButton')}
          {dropdownsInUse > 0 && (
            <span className="min-w-[1.25rem] rounded-full bg-brand-600 px-1.5 text-center text-xs font-semibold leading-5 text-white">
              {dropdownsInUse}
              <span className="sr-only"> {t('activeFiltersSr', { count: dropdownsInUse })}</span>
            </span>
          )}
        </button>
      </div>
      <div id={dropdownsId} className={`${showDropdowns ? 'grid' : 'hidden'} grid-cols-1 gap-3 sm:grid sm:grid-cols-2 xl:grid-cols-4`}>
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
