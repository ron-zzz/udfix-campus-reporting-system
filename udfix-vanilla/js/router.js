// Tiny hash-based router + authenticated app shell.
// No framework: routes are just an array of {test, render} plain objects.

import { auth, reportsStore, themeStore, langStore, addToast } from './state.js';
import * as Pages from './pages.js';
import { esc } from './components.js';

export function navigate(path) {
  location.hash = '#' + path;
}

const NAV = {
  student: [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/profile', label: 'Profile & Settings' },
    { path: '/help', label: 'Help' },
    { path: '/', label: 'Back to Site' },
  ],
  facilities: [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/profile', label: 'Profile & Settings' },
    { path: '/help', label: 'Help' },
    { path: '/', label: 'Back to Site' },
  ],
  admin: [
    { path: '/admin/dashboard', label: 'Dashboard' },
    { path: '/admin/reports', label: 'Report Tracking' },
    { path: '/admin/analytics', label: 'Analytics' },
    { path: '/admin/cases', label: 'Case Management' },
    { path: '/admin/facilities-staff', label: 'Facilities Staff' },
    { path: '/admin/notifications', label: 'Notifications' },
    { path: '/admin/profile', label: 'Profile & Settings' },
    { path: '/admin/help', label: 'Help' },
    { path: '/', label: 'Back to Site' },
  ],
};

// path -> { page, protected: bool }
const ROUTES = [
  { match: (p) => p === '/' || p === '', page: Pages.Landing, protected: false },
  { match: (p) => p === '/login', page: Pages.Login, protected: false },
  { match: (p) => p === '/admin/login', page: Pages.AdminLogin, protected: false },
  { match: (p) => p === '/register', page: Pages.Register, protected: false },
  { match: (p) => p === '/forgot-password', page: Pages.ForgotPassword, protected: false },
  { match: (p) => p === '/dashboard', page: Pages.StudentDashboard, protected: true },
  { match: (p) => p === '/profile', page: Pages.Profile, protected: true },
  { match: (p) => p === '/help', page: Pages.Help, protected: true },
  { match: (p) => p === '/admin/dashboard', page: Pages.AdminDashboard, protected: true },
  { match: (p) => p === '/admin/reports', page: Pages.ReportTracking, protected: true },
  { match: (p) => p === '/admin/analytics', page: Pages.Analytics, protected: true },
  { match: (p) => p === '/admin/cases', page: Pages.CaseManagement, protected: true },
  { match: (p) => p === '/admin/facilities-staff', page: Pages.FacilitiesDashboard, protected: true },
  { match: (p) => p === '/admin/notifications', page: Pages.Notifications, protected: true },
  { match: (p) => p === '/admin/profile', page: Pages.Profile, protected: true },
  { match: (p) => p === '/admin/help', page: Pages.Help, protected: true },
  { match: (p) => p.startsWith('/reports/'), page: Pages.ReportDetails, protected: true, params: (p) => ({ id: decodeURIComponent(p.split('/reports/')[1] || '') }) },
];

let lastPath = null;

export function render() {
  const path = (location.hash || '#/').slice(1) || '/';

  if (path === '/admin-login' || path === '/admin-login/') {
    navigate('/admin/login');
    return;
  }
  if (path === '/admin-dashboard' || path === '/admin-dashboard/') {
    navigate('/admin/dashboard');
    return;
  }
  if (path === '/submit-report' || path === '/submit-report/') {
    navigate('/dashboard');
    return;
  }

  const route = ROUTES.find((r) => r.match(path));

  if (!route) {
    mountBody(Pages.NotFound.render(), (c) => Pages.NotFound.wire(c), false);
    lastPath = path;
    return;
  }

  if (route.protected && !auth.user) {
    navigate(auth.user && auth.user.role === 'admin' ? '/admin/login' : '/login');
    return;
  }

  if (auth.user && route.protected && path.startsWith('/admin/') && auth.user.role !== 'admin') {
    navigate('/dashboard');
    return;
  }

  if (auth.user && auth.user.role === 'admin' && (path === '/dashboard' || path === '/profile' || path === '/help')) {
    navigate('/admin/dashboard');
    return;
  }

  const params = route.params ? route.params(path) : {};
  const isNewEntry = path !== lastPath;
  if (isNewEntry && typeof route.page.onEnter === 'function') route.page.onEnter(params);
  lastPath = path;

  const html = route.page.render(params);

  if (route.protected) {
    mountAppShell(html, (contentEl) => route.page.wire(contentEl, params), path);
  } else {
    mountBody(html, (c) => route.page.wire(c, params), false);
  }
  window.scrollTo(0, 0);
}

function mountBody(html, wireFn, keepShell) {
  const app = document.getElementById('app');
  app.innerHTML = `<div id="page-root">${html}</div>`;
  wireFn(app.querySelector('#page-root'));
}

let dropdownOpen = false;
let drawerOpen = false;

function mountAppShell(pageHtml, wirePageFn, path) {
  const user = auth.user;
  const nav = NAV[user.role] || NAV.student;
  const app = document.getElementById('app');

  const navLinks = (extraClass = '') => nav.map((item) => `
    <a href="${item.path === '/' ? '#/' : '#'+item.path}" class="nav-link ${extraClass} ${path === item.path ? 'active' : ''}">
      ${esc(item.label)}
    </a>`).join('');

  const sidebarInner = `
    <div class="sidebar-header">
      <span class="brand-logo">UD</span>
      <span>
        <div class="brand-name" style="font-size:.95rem">UD-Fix</div>
        <div class="brand-sub">ICT Building</div>
      </span>
    </div>
    <nav class="sidebar-nav">
      ${navLinks()}
      ${user.role === 'admin' ? `<div class="nav-divider"><button class="nav-link danger" data-action="logout" type="button">Log Out</button></div>` : ''}
    </nav>
    <div class="sidebar-help card-dashed">
      <div style="font-weight:600;margin-bottom:.25rem">Need help?</div>
      <div class="muted">Visit the Help page or contact the ICT Building support team.</div>
    </div>`;

  const unread = reportsStore.notifications.filter((n) => !n.read).length;

  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar sidebar-desktop">${sidebarInner}</aside>

      <div class="drawer-overlay ${drawerOpen ? '' : 'hidden'}" id="mobile-drawer">
        <div class="drawer-backdrop" data-action="close-drawer"></div>
        <div class="drawer-panel sidebar">${sidebarInner}</div>
      </div>

      <div class="content-area">
        <header class="topbar">
          <button class="icon-btn menu-btn" id="menu-toggle">Menu</button>
          <div class="topbar-search">
            <input class="input" type="text" placeholder="Search reports..." />
          </div>
          <div class="topbar-spacer"></div>
          <a href="#/admin/notifications" class="icon-btn" style="position:relative">Notifications ${unread ? `<span class="notif-dot"></span>` : ''}</a>
          <button class="icon-btn" id="theme-toggle">${themeStore.theme === 'dark' ? 'Light' : 'Dark'}</button>
          <div class="dropdown">
            <button class="avatar" id="user-menu-btn">${esc(user.initials)}</button>
            <div class="dropdown-menu wide ${dropdownOpen ? '' : 'hidden'}" id="user-dropdown">
              <div class="dropdown-header">
                <div style="font-weight:600;font-size:.9rem">${esc(user.name)}</div>
                <div class="muted" style="font-size:.75rem">${esc(user.email)}</div>
              </div>
              <a href="${user.role === 'admin' ? '#/admin/profile' : '#/profile'}" class="dropdown-item">Profile &amp; Settings</a>
              <a href="${user.role === 'admin' ? '#/admin/help' : '#/help'}" class="dropdown-item">Help</a>
              <div class="role-switch-row">
                ${['student', 'facilities', 'admin'].map((r) => `<button class="role-chip ${user.role === r ? 'active' : ''}" data-switch-role="${r}">${r}</button>`).join('')}
              </div>
              <button class="dropdown-item" style="color:var(--red)" data-action="logout">Log Out</button>
            </div>
          </div>
        </header>
        <main class="page"><div id="page-root">${pageHtml}</div></main>
      </div>
    </div>
    <div id="modal-root"></div>
  `;

  // Shell-level wiring
  app.querySelector('#menu-toggle')?.addEventListener('click', () => { drawerOpen = true; mountAppShell(pageHtml, wirePageFn, path); });
  app.querySelector('[data-action="close-drawer"]')?.addEventListener('click', () => { drawerOpen = false; mountAppShell(pageHtml, wirePageFn, path); });
  app.querySelector('#theme-toggle')?.addEventListener('click', () => { themeStore.toggle(); mountAppShell(pageHtml, wirePageFn, path); });
  app.querySelector('#user-menu-btn')?.addEventListener('click', () => { dropdownOpen = !dropdownOpen; mountAppShell(pageHtml, wirePageFn, path); });
  app.querySelectorAll('[data-action="logout"]').forEach((el) => el.addEventListener('click', (e) => {
    e.preventDefault(); auth.logout(); addToast('You have been logged out.', 'info'); navigate('/login');
  }));
  app.querySelectorAll('[data-switch-role]').forEach((btn) => btn.addEventListener('click', () => {
    auth.loginAsRole(btn.dataset.switchRole);
    dropdownOpen = false;
    const dest = { student: '/dashboard', facilities: '/dashboard', admin: '/admin/dashboard' }[btn.dataset.switchRole];
    navigate(dest);
  }));

  wirePageFn(app.querySelector('#page-root'));
}

window.addEventListener('hashchange', render);
document.addEventListener('DOMContentLoaded', () => {
  themeStore.apply();
  render();
});
