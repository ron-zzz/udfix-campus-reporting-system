import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutGrid, FilePlus2, ListChecks, BarChart3, ArrowLeftCircle, ClipboardList, Bell, Settings,
  HelpCircle, LogOut, X, ChevronRight, Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import Logo from './Logo.jsx';
import useSignOut from '../lib/useSignOut';
import { accountPathFor } from '../lib/roles';
import { isPendingReview } from '../lib/review';

const linksByRole = {
  student: [
    { to: '/dashboard', label: 'dashboard', icon: LayoutGrid },
    { to: '/submit-report', label: 'submitReport', icon: FilePlus2 },
    { to: '/report-tracking', label: 'reportTracking', icon: ListChecks },
    { to: '/notifications', label: 'notifications', icon: Bell, showUnread: true },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'dashboard', icon: LayoutGrid },
    { to: '/admin/reports', label: 'reportTracking', icon: ListChecks },
    { to: '/admin/analytics', label: 'analytics', icon: BarChart3 },
    { to: '/admin/cases', label: 'caseManagement', icon: ClipboardList, showReview: true },
    { to: '/admin/notifications', label: 'notifications', icon: Bell, showUnread: true },
    { to: '/admin/accounts', label: 'accounts', icon: Users },
  ],
};

const itemClass = ({ isActive }) => `flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all ${
  isActive
    ? 'bg-brand-600 text-white shadow-glow ring-1 ring-white/15'
    : 'text-brand-100 hover:bg-brand-700 hover:text-white dark:text-brand-400'
}`;

export default function Sidebar({ onNavigate, onClose }) {
  const { user } = useAuth();
  const { notifications, reports } = useReports();
  const { t } = useLanguage();
  const signOut = useSignOut();
  const role = user?.role || 'student';
  const links = linksByRole[role] || linksByRole.student;
  const unread = notifications.filter((notification) => !notification.read).length;
  // Admins only receive the review flag's emphasis; students see theirs on their own reports.
  const pendingReview = role === 'admin' ? reports.filter(isPendingReview).length : 0;

  return (
    <div className="surface-dark flex h-full flex-col bg-brand-800 text-white">
      <div className="flex h-20 items-center justify-between gap-3 border-b border-brand-700 px-5">
        <Logo inverted subtitle={t('ictBuilding')} />
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            autoFocus
            aria-label={t('closeMenu')}
            className="rounded-xl p-2 text-brand-100 transition hover:bg-brand-700 hover:text-white"
          >
            <X size={20} aria-hidden="true" />
          </button>
        )}
      </div>

      <nav aria-label={t('mainNavigation')} className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {links.map(({ to, label, icon: Icon, showUnread, showReview }) => (
          <NavLink key={to} to={to} onClick={onNavigate} className={itemClass}>
            <Icon size={17} aria-hidden="true" />
            <span className="flex-1">{t(label)}</span>
            {showReview && pendingReview > 0 && (
              <span className="min-w-[1.25rem] rounded-full bg-amber-400 px-1.5 text-center text-xs font-semibold leading-5 text-amber-950">
                {pendingReview > 99 ? '99+' : pendingReview}
                <span className="sr-only"> {t('needReviewSr')}</span>
              </span>
            )}
            {showUnread && unread > 0 && (
              <span className="min-w-[1.25rem] rounded-full bg-white px-1.5 text-center text-xs font-semibold leading-5 text-brand-800">
                {unread > 99 ? '99+' : unread}
                <span className="sr-only"> {t('unread')}</span>
              </span>
            )}
          </NavLink>
        ))}

        <div className="mt-4 space-y-1 border-t border-brand-700 pt-3">
          <NavLink to={accountPathFor(role, 'profile')} onClick={onNavigate} className={itemClass}>
            <Settings size={17} aria-hidden="true" /> {t('profileSettings')}
          </NavLink>
          <NavLink to={accountPathFor(role, 'help')} onClick={onNavigate} className={itemClass}>
            <HelpCircle size={17} aria-hidden="true" /> {t('help')}
          </NavLink>
          <Link to="/" onClick={onNavigate} className={itemClass({ isActive: false })}>
            <ArrowLeftCircle size={17} aria-hidden="true" /> {t('backToSite')}
          </Link>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              if (onNavigate) onNavigate();
            }}
            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-medium text-red-200 transition hover:bg-brand-700 hover:text-red-100"
          >
            <LogOut size={17} aria-hidden="true" /> {t('logout')}
          </button>
        </div>
      </nav>

      <Link
        to={accountPathFor(role, 'help')}
        onClick={onNavigate}
        className="group m-3 mb-4 block rounded-2xl border border-brand-600 bg-brand-700 p-4 text-xs text-brand-50 shadow-soft transition hover:bg-brand-600"
      >
        <span className="mb-1 flex items-center justify-between font-semibold text-white">
          {t('needHelp')}
          <ChevronRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
        </span>
        <span className="text-brand-100 dark:text-brand-400">{t('needHelpDescription')}</span>
      </Link>
    </div>
  );
}
