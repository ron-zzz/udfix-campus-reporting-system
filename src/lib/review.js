// Helpers for reports the AI flagged for staff review (reports.needs_review).
// Emphasis, counts, sorting and the "Needs review only" filter all use isPendingReview, so a
// report stops being emphasized once staff move it out of Under Review. The flag itself is kept
// for the record.

import { normalizeStatus } from './mockData';
import { describeReviewReason } from '../context/LanguageContext.jsx';

export function isPendingReview(report) {
  return Boolean(report?.needsReview) && normalizeStatus(report.status) === 'Under Review';
}

// Severe, not yet resolved and not waiting on review: gets the red outline.
// Reports still waiting on review keep their amber highlight instead.
export function isUrgentSevere(report) {
  return report?.severity === 'Severe' && !isPendingReview(report) && normalizeStatus(report.status) !== 'Resolved';
}

// Most important first: possible misuse, then disagreements, then low confidence.
const REASON_PRIORITY = [
  'photo_reused',
  'photo_authenticity',
  'severity_mismatch',
  'photo_mismatch',
  'low_severity_confidence',
  'low_category_confidence',
  'low_confidence',
];

// The main reason as a sentence, plus how many other reasons there are; null when the
// report has none saved (older reports). Staff-facing wording only.
export function reviewSummary(report, t) {
  const reasons = (report?.aiAssessment?.reviewReasons || [])
    .map((reason) => ({ reason, text: describeReviewReason(reason, t) }))
    .filter((entry) => entry.text);
  if (!reasons.length) return null;

  const rank = (code) => {
    const index = REASON_PRIORITY.indexOf(code);
    return index === -1 ? REASON_PRIORITY.length : index;
  };
  const [first] = [...reasons].sort((a, b) => rank(a.reason.code) - rank(b.reason.code));
  return { text: first.text, extra: reasons.length - 1 };
}
