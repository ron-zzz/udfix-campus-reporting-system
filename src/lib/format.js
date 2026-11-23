// Date helpers. `date` fields are YYYY-MM-DD strings; `createdAt` fields are full timestamps
// (e.g. "2026-11-21T06:40:12.345+00:00"). Every helper accepts either.

export function localeFor(lang) {
  return lang === 'fil' ? 'fil-PH' : 'en-PH';
}

const hasTime = (value) => typeof value === 'string' && value.length > 10 && value.includes('T');

// The calendar day in the viewer's time zone, at local midnight.
function parseDay(value) {
  if (!value) return null;
  if (hasTime(value)) {
    const moment = new Date(value);
    if (Number.isNaN(moment.getTime())) return null;
    return new Date(moment.getFullYear(), moment.getMonth(), moment.getDate());
  }
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

// "Nov 21, 2026"
export function formatDate(value, lang = 'en') {
  const date = parseDay(value);
  if (!date) return value || '';
  return date.toLocaleDateString(localeFor(lang), { year: 'numeric', month: 'short', day: 'numeric' });
}

// "Nov 21, 2026, 2:40 PM"; just the date when the value has no time.
export function formatDateTime(value, lang = 'en') {
  if (!hasTime(value)) return formatDate(value, lang);
  const moment = new Date(value);
  if (Number.isNaN(moment.getTime())) return formatDate(value, lang);
  return moment.toLocaleString(localeFor(lang), {
    year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });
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

// "now", "5 minutes ago", "2 hours ago", then "yesterday" / "3 days ago", then the date.
// Values without a time get the day-level wording from formatRelativeDay.
export function formatRelativeTime(value, lang = 'en', now = Date.now()) {
  if (!hasTime(value)) return formatRelativeDay(value, lang);
  const moment = new Date(value);
  if (Number.isNaN(moment.getTime())) return formatDate(value, lang);
  const seconds = Math.round((moment.getTime() - now) / 1000);
  const elapsed = Math.abs(seconds);
  try {
    const format = new Intl.RelativeTimeFormat(localeFor(lang), { numeric: 'auto' });
    if (elapsed < 45) return format.format(0, 'second');
    if (elapsed < 45 * 60) return format.format(Math.round(seconds / 60), 'minute');
    // Within the same day, hours read better than "today".
    if (elapsed < 22 * 3600 && parseDay(value)?.getTime() === parseDay(new Date(now).toISOString())?.getTime()) {
      return format.format(Math.round(seconds / 3600), 'hour');
    }
  } catch {
    return formatDateTime(value, lang);
  }
  return formatRelativeDay(value, lang);
}

// "da•••••@dlsud.edu.ph": the same masking the server uses (server/twoFactor.js) when it
// reports where a sign-in code went, so the address looks the same before and after sending.
export function maskEmail(email) {
  const [name = '', domain = ''] = String(email || '').split('@');
  if (!domain) return String(email || '');
  return `${name.slice(0, 2)}${'•'.repeat(Math.max(1, name.length - 2))}@${domain}`;
}
