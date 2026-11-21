// Date helpers. Report dates are stored as YYYY-MM-DD strings.

export function localeFor(lang) {
  return lang === 'fil' ? 'fil-PH' : 'en-PH';
}

function parseDay(value) {
  if (!value) return null;
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

// "Nov 21, 2026"
export function formatDate(value, lang = 'en') {
  const date = parseDay(value);
  if (!date) return value || '';
  return date.toLocaleDateString(localeFor(lang), { year: 'numeric', month: 'short', day: 'numeric' });
}

// "today", "yesterday", "3 days ago"; older dates fall back to formatDate.
export function formatRelativeDay(value, lang = 'en') {
  const date = parseDay(value);
  if (!date) return value || '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((date.getTime() - today.getTime()) / 86400000);
  if (diffDays < -6 || diffDays > 0) return formatDate(value, lang);
  try {
    return new Intl.RelativeTimeFormat(localeFor(lang), { numeric: 'auto' }).format(diffDays, 'day');
  } catch {
    return formatDate(value, lang);
  }
}
