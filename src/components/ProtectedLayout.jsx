import React, { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import MobileTabBar from './MobileTabBar.jsx';
import { PageLoader } from './Spinner.jsx';
import { base, pageEnter, spring } from '../lib/transitions';

export default function ProtectedLayout() {
  const { user, isLoading, secondFactor } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const drawerRef = useRef(null);

  useEffect(() => { setDrawerOpen(false); }, [location.pathname]);

  // Mobile drawer: Escape closes it, the page behind doesn't scroll, focus returns to the menu button.
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const handleKey = (event) => {
      if (event.key === 'Escape') { setDrawerOpen(false); return; }
      if (event.key !== 'Tab') return;
      // Keep Tab inside the drawer.
      const items = drawerRef.current?.querySelectorAll('a[href], button:not([disabled])');
      if (!items?.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      else if (!drawerRef.current.contains(document.activeElement)) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const menuButton = menuButtonRef.current;
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
      menuButton?.focus();
    };
  }, [drawerOpen]);

  if (isLoading) return <PageLoader fullScreen label={t('checkingSignIn')} />;
  // Signed in with the password, but the code step isn't done yet.
  if (secondFactor) return <Navigate to="/verify" replace />;
  if (!user) return <Navigate to="/login" replace />;
  const isStudent = user.role === 'student';

  // The app fades in on arrival (e.g. after sign-in) while the sidebar, top bar and tab bar slide
  // in on their own. Opacity only here: a transform would pin the fixed sidebar and tab bar to the
  // page instead of the screen while it plays.
  return (
    <motion.div className="min-h-screen bg-bg text-ink" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={base}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-soft"
      >
        {t('skipToContent')}
      </a>
      {/* Centered against the full window width (100vw), which doesn't change when the page
          scrollbar appears or disappears, so the shell and fixed sidebar don't shift between pages. */}
      <div className="ml-[max(0px,calc((100vw_-_1600px)/2))] flex max-w-[1600px]">
        <aside className="hidden w-72 shrink-0 lg:block">
          {/* layoutScroll on the fixed containers: Motion then measures the sidebar's sliding
              highlight against the window, not the page, so the scroll-to-top on each page change
              (App.jsx) doesn't send it flying in from where the page was scrolled. */}
          <motion.div
            layoutScroll
            className="fixed h-screen w-72 border-r border-border"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            transition={spring}
          >
            <Sidebar />
          </motion.div>
        </aside>

        <AnimatePresence>
          {drawerOpen && (
            <motion.div ref={drawerRef} layoutScroll key="drawer" className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label={t('mainNavigation')}>
              <motion.div
                aria-hidden="true"
                className="absolute inset-0 bg-black/60"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={base}
                onClick={() => setDrawerOpen(false)}
              />
              <motion.div
                className="absolute left-0 top-0 h-full w-72 max-w-[85vw] shadow-soft"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={spring}
              >
                <Sidebar onNavigate={() => setDrawerOpen(false)} onClose={() => setDrawerOpen(false)} />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="min-w-0 flex-1">
          <Topbar onMenuClick={() => setDrawerOpen(true)} menuButtonRef={menuButtonRef} menuOpen={drawerOpen} />
          {/* Students get extra bottom space on phones so the tab bar never covers content. */}
          <main
            id="main-content"
            tabIndex={-1}
            className={`mx-auto max-w-7xl p-4 focus:outline-none sm:p-6 lg:p-8 ${isStudent ? 'pb-28 sm:pb-28 lg:pb-8' : ''}`}
          >
            <motion.div key={location.pathname} {...pageEnter}>
              <Outlet />
            </motion.div>
          </main>
        </div>
      </div>
      {isStudent && <MobileTabBar />}
    </motion.div>
  );
}
