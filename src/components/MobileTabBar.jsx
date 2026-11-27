import React from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'motion/react';
import { Bell, FilePlus2, LayoutGrid, ListChecks, User } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { spring } from '../lib/transitions';

// Students usually report from their phone at the problem, so on small screens the main pages sit in
// a bottom bar, with a raised "Report" button in the middle. Hidden from lg up, where the sidebar shows.
const TABS = [
  { to: '/dashboard', label: 'tabHome', icon: LayoutGrid },
  { to: '/report-tracking', label: 'tabMyReports', icon: ListChecks },
  { to: '/submit-report', label: 'tabReport', icon: FilePlus2, primary: true },
  { to: '/notifications', label: 'tabAlerts', icon: Bell, showUnread: true },
  { to: '/profile', label: 'profile', icon: User },
];

export default function MobileTabBar() {
  const { t } = useLanguage();
  const { notifications } = useReports();
  const unread = notifications.filter((notification) => !notification.read).length;

  return (
    <motion.nav
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      transition={spring}
      aria-label={t('quickNavigation')}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-soft backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
        {TABS.map(({ to, label, icon: Icon, primary, showUnread }) => (
          <li key={to} className="flex">
            <NavLink
              to={to}
              className={({ isActive }) => `flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition ${
                isActive ? 'text-accent' : 'text-muted hover:text-ink'
              }`}
            >
              {({ isActive }) => (
                <>
                  {primary ? (
                    <span
                      aria-hidden="true"
                      className={`-mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-white shadow-glow ring-4 ring-bg-card ${
                        isActive ? 'bg-brand-700' : ''
                      }`}
                    >
                      <Icon size={22} />
                    </span>
                  ) : (
                    <span aria-hidden="true" className="relative">
                      <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
                      {showUnread && unread > 0 && (
                        <span className="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full bg-red-600 ring-2 ring-bg-card" />
                      )}
                    </span>
                  )}
                  <span>{t(label)}</span>
                  {showUnread && unread > 0 && <span className="sr-only">, {unread} {t('unread')}</span>}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </motion.nav>
  );
}
