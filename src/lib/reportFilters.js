import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { normalizeSeverity, normalizeStatus } from './mockData';
import { translateOption } from '../context/LanguageContext.jsx';
import { isPendingReview } from './review';

export const DEFAULT_FILTERS = { q: '', category: 'All', status: 'All', severity: 'All', review: false, sort: 'newest', view: 'all' };
// Tabs that split reports by progress: unresolved work, finished work, or everything.
export const REPORT_VIEWS = ['active', 'completed', 'all'];
const SEVERITY_RANK = { Mild: 0, Concerning: 1, Severe: 2 };

// Report list filters kept in the URL, so they survive reloads, can be linked to
// (e.g. a dashboard card opening "?status=Resolved"), and update when the topbar search changes ?q=.
// A page can choose its own default tab (`view`) and sort; values equal to a default stay out of the URL.
export function useReportFilters({ defaultView = DEFAULT_FILTERS.view, defaultSort = DEFAULT_FILTERS.sort } = {}) {
  const [params, setParams] = useSearchParams();
  const defaults = useMemo(
    () => ({ ...DEFAULT_FILTERS, view: defaultView, sort: defaultSort }),
    [defaultView, defaultSort],
  );

  const filters = useMemo(() => {
    const view = params.get('view');
    return {
      q: params.get('q') || '',
      category: params.get('category') || 'All',
      status: params.get('status') || 'All',
      severity: params.get('severity') || 'All',
      review: params.get('review') === '1',
      sort: params.get('sort') || defaults.sort,
      view: REPORT_VIEWS.includes(view) ? view : defaults.view,
    };
  }, [params, defaults]);

  const page = Math.max(1, Number.parseInt(params.get('page') || '1', 10) || 1);

  const update = useCallback((changes) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      Object.entries(changes).forEach(([key, value]) => {
        const isDefault = value === '' || value === false || value == null
          || value === defaults[key] || (key === 'page' && Number(value) <= 1);
        if (isDefault) next.delete(key);
        else next.set(key, value === true ? '1' : String(value));
      });
      if (!('page' in changes)) next.delete('page');
      return next;
    }, { replace: true });
  }, [setParams, defaults]);

  const setFilter = useCallback((key, value) => update({ [key]: value }), [update]);
  const setPage = useCallback((value) => update({ page: value }), [update]);
  // Clears the filters but keeps the current tab, which isn't a filter.
  const clearFilters = useCallback(() => {
    setParams((current) => {
      const next = new URLSearchParams();
      if (current.get('view')) next.set('view', current.get('view'));
      return next;
    }, { replace: true });
  }, [setParams]);

  const hasActiveFilters = filters.q !== '' || filters.category !== 'All' || filters.status !== 'All'
    || filters.severity !== 'All' || filters.review;

  return { filters, page, setFilter, setPage, clearFilters, hasActiveFilters };
}

export function sortReports(list, sort) {
  // The full timestamp, so reports from the same day still sort; Supabase timestamps share one
  // offset, so comparing them as text is correct.
  const key = (report) => report.createdAt || report.date;
  const byNewest = (a, b) => (key(a) < key(b) ? 1 : key(a) > key(b) ? -1 : 0);
  const sorted = [...list];
  if (sort === 'oldest') sorted.sort((a, b) => byNewest(b, a));
  else if (sort === 'severity') {
    sorted.sort((a, b) => (
      SEVERITY_RANK[normalizeSeverity(b.severity)] - SEVERITY_RANK[normalizeSeverity(a.severity)] || byNewest(a, b)
    ));
  } else sorted.sort(byNewest);
  return sorted;
}

// Search matches the ID, title, location and category, in English and in the selected language.
export function applyReportFilters(reports, filters, t) {
  const query = filters.q.trim().toLowerCase();
  const matches = reports.filter((report) => {
    if (query) {
      const haystack = [
        report.id, report.title, report.building, report.zone, report.zone && translateOption(report.zone, t),
        report.floor, report.room, report.locationDetails, report.category, translateOption(report.category, t),
      ].filter(Boolean).join(' ').toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    if (filters.category !== 'All' && report.category !== filters.category) return false;
    if (filters.status !== 'All' && normalizeStatus(report.status) !== filters.status) return false;
    if (filters.severity !== 'All' && normalizeSeverity(report.severity) !== filters.severity) return false;
    if (filters.review && !isPendingReview(report)) return false;
    if (filters.view === 'active' && normalizeStatus(report.status) === 'Resolved') return false;
    if (filters.view === 'completed' && normalizeStatus(report.status) !== 'Resolved') return false;
    return true;
  });
  return sortReports(matches, filters.sort);
}
