// Role-aware routes, so links never send someone to a page their role redirects away from.

// Admins are the FMO (facilities) staff; there is no separate facilities role.
export const isStaff = (role) => role === 'admin';

// Labels for non-admin accounts. They only change what's displayed: every one of them has
// the 'student' role and the same access. Set by an admin when adding the account
// (profiles.affiliation).
export const AFFILIATIONS = ['student', 'faculty', 'staff'];

// The label to show for an account (translate it with translateOption): admins are FMO.
export const accountLabel = (user) => (user?.role === 'admin' ? 'admin' : user?.affiliation || 'student');

// Admins may permanently delete reports before repair work starts (matches admin_delete_report in the database).
export const ADMIN_DELETABLE_STATUSES = ['Under Review'];
export const canAdminDelete = (user, report) => (
  user?.role === 'admin' && Boolean(report) && ADMIN_DELETABLE_STATUSES.includes(report.status)
);

export function homePathFor(role) {
  if (role === 'admin') return '/admin/dashboard';
  return '/dashboard';
}

// Admins work on reports in Case Management; everyone else follows their own reports.
export function reportsPathFor(role) {
  return role === 'admin' ? '/admin/cases' : '/report-tracking';
}

// Profile, help and notifications live under /admin for administrators.
export function accountPathFor(role, page) {
  return role === 'admin' ? `/admin/${page}` : `/${page}`;
}

// Report list pre-filtered through URL params, e.g. reportsLink('admin', { status: 'Resolved' }).
// Case Management opens on unresolved reports, so admin links show every report (the "All" tab)
// unless they pick a view; otherwise a link like status=Resolved would show an empty list.
export function reportsLink(role, params = {}) {
  const withView = role === 'admin' && !params.view ? { view: 'all', ...params } : params;
  const search = new URLSearchParams(
    Object.entries(withView).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  ).toString();
  const base = reportsPathFor(role);
  return search ? `${base}?${search}` : base;
}
