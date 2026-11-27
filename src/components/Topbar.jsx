import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Search, Bell, ChevronDown, Menu, LogOut, User, HelpCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import LanguageToggle from './LanguageToggle.jsx';
import NotificationItem, { useOpenNotification } from './NotificationItem.jsx';
import useDismiss from '../lib/useDismiss';
import useSignOut from '../lib/useSignOut';
import { accountLabel, accountPathFor, reportsLink } from '../lib/roles';
import { fast, spring } from '../lib/transitions';

const MENU_MOTION = {
  initial: { opacity: 0, scale: 0.96, y: -4 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.98, y: -2 },
  transition: fast,
};

export default function Topbar({ onMenuClick, menuButtonRef, menuOpen = false }) {
  const { user } = useAuth();
  const { notifications, markNotificationRead, markAllNotificationsRead } = useReports();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const signOut = useSignOut();
  const openNotification = useOpenNotification();
  const role = user?.role;

  const [openMenu, setOpenMenu] = useState(null); // 'notifications' | 'account' | null
  const [search, setSearch] = useState('');
  const notificationsRef = useRef(null);
  const accountRef = useRef(null);
  const closeMenus = useCallback(() => setOpenMenu(null), []);
  useDismiss(notificationsRef, openMenu === 'notifications', closeMenus);
  useDismiss(accountRef, openMenu === 'account', closeMenus);

  useEffect(() => { setOpenMenu(null); }, [location.pathname]);

  const toggleMenu = (name) => setOpenMenu((current) => (current === name ? null : name));
  const unread = notifications.filter((notification) => !notification.read).length;

  const submitSearch = (event) => {
    event.preventDefault();
    const query = search.trim();
    navigate(reportsLink(role, { q: query }));
  };

  return (
    // Drops in when the app opens; animated itself, since a wrapper would stop it sticking.
    <motion.header
      initial={{ y: '-100%' }}
      animate={{ y: 0 }}
      transition={spring}
      className="sticky top-0 z-30 border-b border-border/80 bg-bg/85 backdrop-blur-xl"
    >
      {/* Same side padding as <main>, so the search box lines up with the page title. */}
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={onMenuClick}
          aria-label={t('openMenu')}
          aria-expanded={menuOpen}
          className="icon-btn lg:hidden"
        >
          <Menu size={22} aria-hidden="true" />
        </button>

        {/* Admins search every report (Case Management); everyone else searches their own (My Reports). */}
        <form role="search" onSubmit={submitSearch} className="hidden max-w-md flex-1 sm:block">
          <label htmlFor="topbar-search" className="sr-only">{t('searchReports')}</label>
          <div className="relative">
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="topbar-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={role === 'admin' ? t('searchPlaceholder') : t('searchYourReports')}
              className="input rounded-2xl pl-9"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1">
          <LanguageToggle variant="ghost" />
          <ThemeToggle variant="ghost" />

          {/* Not `relative` on phones: the panel is then placed against the header and spans the
              screen, instead of hanging off the left edge from the bell. */}
          <div ref={notificationsRef} className="sm:relative">
            <button
              type="button"
              onClick={() => toggleMenu('notifications')}
              aria-expanded={openMenu === 'notifications'}
              aria-controls="topbar-notifications"
              aria-label={unread > 0 ? t('notificationsWithUnread', { count: unread }) : t('notifications')}
              className="icon-btn relative"
            >
              <Bell size={18} aria-hidden="true" />
              {unread > 0 && (
                <span aria-hidden="true" className="absolute right-1 top-1 min-w-[1.125rem] rounded-full bg-red-600 px-1 text-center text-[10px] font-semibold leading-[1.125rem] text-white ring-2 ring-bg">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>
            <AnimatePresence>
              {openMenu === 'notifications' && (
                <motion.div
                  key="notifications"
                  id="topbar-notifications"
                  {...MENU_MOTION}
                  className="absolute left-4 right-4 top-full z-50 mt-2 origin-top-right overflow-hidden rounded-2xl border border-border bg-bg-card text-ink shadow-soft sm:left-auto sm:right-0 sm:top-auto sm:w-80"
                >
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <span className="text-sm font-semibold">{t('notifications')}</span>
                    {unread > 0 && (
                      <button type="button" onClick={markAllNotificationsRead} className="rounded-lg text-xs font-medium text-accent hover:underline">
                        {t('markAllRead')}
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="p-4 text-sm text-muted">{t('noNotifications')}</p>
                  ) : (
                    <ul className="max-h-80 overflow-y-auto">
                      {notifications.slice(0, 6).map((notification) => (
                        <NotificationItem
                          key={notification.id}
                          notification={notification}
                          compact
                          onOpen={(item) => { setOpenMenu(null); openNotification(item); }}
                          onMarkRead={markNotificationRead}
                        />
                      ))}
                    </ul>
                  )}
                  <button
                    type="button"
                    onClick={() => { setOpenMenu(null); navigate(accountPathFor(role, 'notifications')); }}
                    className="w-full border-t border-border px-4 py-2.5 text-sm font-medium text-accent transition hover:bg-bg-soft"
                  >
                    {t('viewAll')}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div ref={accountRef} className="relative">
            <button
              type="button"
              onClick={() => toggleMenu('account')}
              aria-expanded={openMenu === 'account'}
              aria-controls="topbar-account"
              aria-label={t('accountMenu')}
              className="flex items-center gap-1.5 rounded-xl p-1 transition hover:bg-bg-soft"
            >
              <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                {user?.initials || 'U'}
              </span>
              <ChevronDown size={16} aria-hidden="true" className={`hidden text-muted transition-transform sm:block ${openMenu === 'account' ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {openMenu === 'account' && (
                <motion.div
                  key="account"
                  id="topbar-account"
                  {...MENU_MOTION}
                  className="absolute right-0 z-50 mt-2 w-60 origin-top-right overflow-hidden rounded-2xl border border-border bg-bg-card text-ink shadow-soft"
                >
                  <div className="border-b border-border px-4 py-3">
                    <div className="truncate text-sm font-medium">{user?.name}</div>
                    {user?.email && <div className="truncate text-xs text-muted">{user.email}</div>}
                    <div className="mt-1 text-xs text-muted">{translateOption(accountLabel(user), t)}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setOpenMenu(null); navigate(accountPathFor(role, 'profile')); }}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm transition hover:bg-bg-soft"
                  >
                    <User size={14} aria-hidden="true" /> {t('profileSettings')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setOpenMenu(null); navigate(accountPathFor(role, 'help')); }}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm transition hover:bg-bg-soft"
                  >
                    <HelpCircle size={14} aria-hidden="true" /> {t('help')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setOpenMenu(null); signOut(); }}
                    className="flex w-full items-center gap-2 border-t border-border px-4 py-2.5 text-left text-sm text-danger transition hover:bg-bg-soft"
                  >
                    <LogOut size={14} aria-hidden="true" /> {t('logout')}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.header>
  );
}
