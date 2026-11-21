import React, { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import { PageLoader } from './Spinner.jsx';

export default function ProtectedLayout() {
  const { user, isLoading } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef(null);

  useEffect(() => { setDrawerOpen(false); }, [location.pathname]);

  // Mobile drawer: Escape closes it, the page behind doesn't scroll, focus returns to the menu button.
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const handleKey = (event) => { if (event.key === 'Escape') setDrawerOpen(false); };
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
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-bg text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-soft"
      >
        {t('skipToContent')}
      </a>
      <div className="mx-auto flex max-w-[1600px]">
        <aside className="hidden w-72 shrink-0 lg:block">
          <div className="fixed h-screen w-72 border-r border-border">
            <Sidebar />
          </div>
        </aside>

        {drawerOpen && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label={t('mainNavigation')}>
            <div aria-hidden="true" className="absolute inset-0 bg-black/60 animate-fade-in" onClick={() => setDrawerOpen(false)} />
            <div className="absolute left-0 top-0 h-full w-72 max-w-[85vw] shadow-soft animate-slide-in-left">
              <Sidebar onNavigate={() => setDrawerOpen(false)} onClose={() => setDrawerOpen(false)} />
            </div>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <Topbar onMenuClick={() => setDrawerOpen(true)} menuButtonRef={menuButtonRef} menuOpen={drawerOpen} />
          <main id="main-content" tabIndex={-1} className="mx-auto max-w-7xl p-4 focus:outline-none sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
