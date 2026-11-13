import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutGrid, FilePlus2, ListChecks, BarChart3, ShieldCheck, Wrench,
  ArrowLeftCircle, ClipboardList, Bell, Settings, HelpCircle, LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const linksByRole = {
  student: [
    { to: '/dashboard', label: 'dashboard', icon: LayoutGrid },
    { to: '/report-tracking', label: 'reportTracking', icon: ListChecks },
    { to: '/notifications', label: 'notifications', icon: Bell },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'dashboard', icon: LayoutGrid },
    { to: '/admin/reports', label: 'reportTracking', icon: ListChecks },
    { to: '/admin/analytics', label: 'analytics', icon: BarChart3 },
    { to: '/admin/cases', label: 'caseManagement', icon: ClipboardList },
    { to: '/admin/facilities-staff', label: 'facilitiesStaff', icon: Wrench },
    { to: '/admin/notifications', label: 'notifications', icon: Bell },
  ],
  facilities: [
    { to: '/dashboard', label: 'dashboard', icon: LayoutGrid },
    { to: '/submit-report', label: 'submitReport', icon: FilePlus2 },
    { to: '/report-tracking', label: 'reportTracking', icon: ListChecks },
    { to: '/analytics', label: 'analytics', icon: BarChart3 },
    { to: '/facilities-dashboard', label: 'facilitiesStaff', icon: Wrench },
    { to: '/notifications', label: 'notifications', icon: Bell },
  ],
};

export default function Sidebar({ onNavigate }) {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const links = linksByRole[user?.role] || linksByRole.student;

  return (
    <div className="flex h-full flex-col bg-brand-800 text-white">
      <div className="flex h-20 items-center gap-3 border-b border-brand-700 px-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-lg font-bold text-brand-800 shadow-soft">
          <ShieldCheck size={18} />
        </div>
        <div>
          <div className="text-base font-bold leading-tight tracking-tight">UD-Fix</div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-brand-100 dark:text-brand-400">ICT Building</div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-brand-500 text-white shadow-glow ring-1 ring-white/15'
                  : 'text-brand-100 dark:text-brand-400 hover:bg-brand-700 hover:text-white'
              }`
            }
          >
            <Icon size={17} />
            {t(label)}
          </NavLink>
        ))}

        {(user?.role === 'student' ? (
          <div className="mt-4 space-y-1 border-t border-brand-700 pt-3">
            <NavLink
              to="/profile"
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand-500 text-white ring-1 ring-white/15'
                    : 'text-brand-100 dark:text-brand-400 hover:bg-brand-700 hover:text-white'
                }`
              }
            >
              <Settings size={17} /> {t('profileSettings')}
            </NavLink>
            <NavLink
              to="/help"
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand-500 text-white ring-1 ring-white/15'
                    : 'text-brand-100 dark:text-brand-400 hover:bg-brand-700 hover:text-white'
                }`
              }
            >
              <HelpCircle size={17} /> {t('help')}
            </NavLink>
            <button
              onClick={() => navigate('/')}
              className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-medium text-brand-100 dark:text-brand-400 transition hover:bg-brand-700 hover:text-white"
            >
              <ArrowLeftCircle size={17} /> {t('backToSite')}
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-1 border-t border-brand-700 pt-3">
            <NavLink
              to={user?.role === 'admin' ? '/admin/profile' : '/profile'}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand-500 text-white ring-1 ring-white/15'
                    : 'text-brand-100 dark:text-brand-400 hover:bg-brand-700 hover:text-white'
                }`
              }
            >
              <Settings size={17} /> {t('profileSettings')}
            </NavLink>
            <NavLink
              to={user?.role === 'admin' ? '/admin/help' : '/help'}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand-500 text-white ring-1 ring-white/15'
                    : 'text-brand-100 dark:text-brand-400 hover:bg-brand-700 hover:text-white'
                }`
              }
            >
              <HelpCircle size={17} /> {t('help')}
            </NavLink>
            <button
              onClick={() => navigate('/')}
              className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-medium text-brand-100 dark:text-brand-400 transition hover:bg-brand-700 hover:text-white"
            >
              <ArrowLeftCircle size={17} /> {t('backToSite')}
            </button>
            {user?.role === 'admin' && (
              <button
                onClick={async () => {
                  try {
                    await logout();
                    navigate('/admin/login', { replace: true });
                    if (onNavigate) onNavigate();
                  } catch (error) {
                    addToast(`Could not sign out: ${error.message}`, 'error');
                  }
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-medium text-red-200 transition hover:bg-brand-700 hover:text-red-100"
              >
                <LogOut size={17} /> {t('logout')}
              </button>
            )}
          </div>
        ))}
      </nav>

      <div className="m-3 mb-4 rounded-2xl border border-brand-600 bg-brand-700 p-4 text-xs text-brand-50 shadow-soft">
        <div className="mb-1 font-semibold text-white">{t('needHelp')}</div>
        <div className="text-brand-100 dark:text-brand-400">{t('needHelpDescription')}</div>
      </div>
    </div>
  );
}
