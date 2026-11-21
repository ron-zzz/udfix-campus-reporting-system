// Role-aware routes, so links never send someone to a page their role redirects away from.

export const isStaff = (role) => role === 'admin' || role === 'facilities';

export function homePathFor(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'facilities') return '/facilities-dashboard';
  return '/dashboard';
}

export function reportsPathFor(role) {
  return role === 'admin' ? '/admin/reports' : '/report-tracking';
}

// Profile, help and notifications live under /admin for administrators.
export function accountPathFor(role, page) {
  return role === 'admin' ? `/admin/${page}` : `/${page}`;
}

// Report list pre-filtered through URL params, e.g. reportsLink('admin', { status: 'Resolved' }).
export function reportsLink(role, params = {}) {
  const search = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  ).toString();
  const base = reportsPathFor(role);
  return search ? `${base}?${search}` : base;
}
