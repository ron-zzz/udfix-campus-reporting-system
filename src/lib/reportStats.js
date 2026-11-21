// Numbers computed from real report data, shared by the admin dashboard, analytics and case management.
import { localeFor } from './format';
import { normalizeStatus } from './mockData';
import { isPendingReview } from './review';

const DAY_MS = 86400000;

export function reportMonthKey(date) {
  const parsed = new Date(`${String(date).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, '0')}`;
}

function keyFor(year, monthIndex) {
  const date = new Date(Date.UTC(year, monthIndex, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

// "Nov 26"
export function monthLabel(key, lang = 'en') {
  const [year, month] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, 1))
    .toLocaleDateString(localeFor(lang), { month: 'short', year: '2-digit', timeZone: 'UTC' });
}

// Report counts for the last `months` months, ending at this month
// (or at the latest report's month, if that is later).
export function monthlyCounts(reports, lang = 'en', months = 9) {
  const counts = {};
  reports.forEach((report) => {
    const key = reportMonthKey(report.date);
    if (key) counts[key] = (counts[key] || 0) + 1;
  });
  const keys = Object.keys(counts).sort();
  if (keys.length === 0) return [];

  const now = new Date();
  const currentKey = keyFor(now.getFullYear(), now.getMonth());
  const endKey = keys[keys.length - 1] > currentKey ? keys[keys.length - 1] : currentKey;
  const [endYear, endMonth] = endKey.split('-').map(Number);

  return Array.from({ length: months }, (_, index) => {
    const key = keyFor(endYear, endMonth - 1 - (months - 1 - index));
    return { key, month: monthLabel(key, lang), reports: counts[key] || 0 };
  });
}

// Category counts in the latest month with reports compared with the previous month that had reports.
export function categoryTrends(reports, limit = 5) {
  const countsByMonth = {};
  reports.forEach((report) => {
    const key = reportMonthKey(report.date);
    if (!key || !report.category) return;
    countsByMonth[key] ||= {};
    countsByMonth[key][report.category] = (countsByMonth[key][report.category] || 0) + 1;
  });
  const months = Object.keys(countsByMonth).sort();
  const current = months[months.length - 1] || null;
  const previous = months.length > 1 ? months[months.length - 2] : null;
  const currentCounts = current ? countsByMonth[current] : {};
  const previousCounts = previous ? countsByMonth[previous] : {};

  const items = [...new Set([...Object.keys(currentCounts), ...Object.keys(previousCounts)])]
    .map((category) => {
      const now = currentCounts[category] || 0;
      const before = previousCounts[category] || 0;
      return {
        category,
        current: now,
        previous: before,
        change: before ? Math.round(((now - before) / before) * 100) : null,
      };
    })
    .sort((a, b) => b.current - a.current || b.previous - a.previous || a.category.localeCompare(b.category))
    .slice(0, limit);

  return { items, current, previous };
}

// [{ name, count }] sorted by count, for bar charts.
export function countBy(reports, getKey, limit) {
  const counts = {};
  reports.forEach((report) => {
    const key = getKey(report);
    if (key) counts[key] = (counts[key] || 0) + 1;
  });
  const rows = Object.entries(counts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return limit ? rows.slice(0, limit) : rows;
}

// Reports the AI flagged for staff review. "pending" are flagged and not yet resolved (isPendingReview);
// "flagged" counts every flagged report, resolved ones included. Each reason counts once per report.
export function reviewStats(reports) {
  const flaggedReports = reports.filter((report) => report.needsReview);
  const pendingReports = reports.filter(isPendingReview);
  const reasonCounts = {};
  flaggedReports.forEach((report) => {
    const codes = new Set((report.aiAssessment?.reviewReasons || []).map((reason) => reason?.code).filter(Boolean));
    codes.forEach((code) => { reasonCounts[code] = (reasonCounts[code] || 0) + 1; });
  });

  return {
    pending: pendingReports.length,
    pendingUnderReview: pendingReports.filter((report) => normalizeStatus(report.status) === 'Under Review').length,
    pendingInProgress: pendingReports.filter((report) => normalizeStatus(report.status) === 'In Progress').length,
    pendingReports,
    flagged: flaggedReports.length,
    flaggedResolved: flaggedReports.filter((report) => normalizeStatus(report.status) === 'Resolved').length,
    rate: reports.length ? Math.round((flaggedReports.length / reports.length) * 100) : 0,
    reasons: Object.entries(reasonCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
  };
}

const dayStamp = (value) => {
  if (!value) return null;
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date.getTime();
};

// Average days from submission to the latest "Resolved" event, or null when nothing is resolved yet.
export function averageResolutionDays(reports) {
  const durations = reports
    .filter((report) => report.status === 'Resolved')
    .map((report) => {
      const resolvedEvents = (report.timeline || []).filter((event) => event.status === 'Resolved');
      const resolvedAt = dayStamp(resolvedEvents[resolvedEvents.length - 1]?.date);
      const submittedAt = dayStamp(report.date);
      return resolvedAt != null && submittedAt != null ? Math.max(0, (resolvedAt - submittedAt) / DAY_MS) : null;
    })
    .filter((days) => days != null);
  if (durations.length === 0) return null;
  return durations.reduce((sum, days) => sum + days, 0) / durations.length;
}
