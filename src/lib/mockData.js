// Static reference data (categories, severities, statuses, badge colors).

export const CATEGORIES = [
  'Facility Damage',
  'Electrical Issue',
  'Plumbing Issue',
  'Sanitation Concern',
  'Classroom Equipment',
  'IT Equipment',
  'Internet or Network',
  'Air Conditioning or Ventilation',
  'Safety Concern',
  'Accessibility Concern',
  'Other',
];

export const SEVERITIES = ['Severe', 'Concerning', 'Mild'];

export function normalizeSeverity(severity) {
  if (severity === 'Critical' || severity === 'Major') return 'Severe';
  if (severity === 'Minor') return 'Mild';
  if (severity === 'Moderate') return 'Concerning';
  return SEVERITIES.includes(severity) ? severity : 'Mild';
}

// New reports start at Under Review; there is no separate "Submitted" step.
export const STATUSES = ['Under Review', 'In Progress', 'Resolved'];
export const STATUS_FILTER_OPTIONS = STATUSES;

export function normalizeStatus(status) {
  const legacyStatuses = {
    Submitted: 'Under Review',
    Pending: 'Under Review',
    Assigned: 'In Progress',
    'Waiting for Information': 'Under Review',
    Closed: 'Resolved',
    Duplicate: 'Resolved',
  };
  const normalizedStatus = legacyStatuses[status] || status;
  return STATUSES.includes(normalizedStatus) ? normalizedStatus : 'Under Review';
}

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'fil', label: 'Filipino' },
];

// Severity renders as a round outlined pill with a colored dot; status renders as a small
// square-cornered tag. Different shapes keep the two badges distinguishable side by side.
// Text uses the theme tones (text-info / -warning / -danger), which pass 4.5:1 on cards.
// Mild is blue, not green: green already means the brand and "Resolved".
// Dots and outlines use the chart colors (validated against the card in both themes), so a
// severity looks the same in a badge and in a chart.
export const SEVERITY_COLOR = {
  Mild: { border: 'border-[color:var(--chart-mild)]', text: 'text-info', dot: 'bg-[var(--chart-mild)]' },
  Concerning: { border: 'border-[color:var(--chart-concerning)]', text: 'text-warning', dot: 'bg-[var(--chart-concerning)]' },
  Severe: { border: 'border-[color:var(--chart-severe)]', text: 'text-danger', dot: 'bg-[var(--chart-severe)]' },
};

// One green, told apart by fill like a repair tag: outlined while it waits, tinted while the
// repair is underway, solid once it's fixed. Every badge also names the status in words.
export const STATUS_COLOR = {
  'Under Review': { bg: 'bg-transparent', border: 'border-control', text: 'text-ink' },
  'In Progress': { bg: 'bg-brand-500/15', border: 'border-brand-500/40', text: 'text-accent' },
  Resolved: { bg: 'bg-brand-700', border: 'border-brand-700', text: 'text-white' },
};

