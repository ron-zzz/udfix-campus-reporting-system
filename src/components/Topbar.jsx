import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, ChevronDown, Menu, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import ThemeToggle from './ThemeToggle.jsx';

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const { notifications } = useReports();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div className="sticky top-0 z-30 border-b border-border/80 bg-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <button className="rounded-xl p-2 text-muted transition hover:bg-bg-soft hover:text-ink lg:hidden" onClick={onMenuClick}>
          <Menu size={22} />
        </button>

        <div className="hidden max-w-md flex-1 items-center gap-2 sm:flex">
          <div className="relative w-full">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              placeholder={t('searchPlaceholder')}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const route = user?.role === 'admin' ? '/admin/reports' : '/report-tracking';
                  navigate(`${route}?q=${encodeURIComponent(e.target.value)}`);
                }
              }}
              className="w-full rounded-2xl border border-border bg-bg-soft py-2.5 pl-9 pr-3 text-sm text-ink outline-none ring-0 placeholder:text-muted focus:border-brand-500 focus:bg-bg-card"
            />
          </div>
        </div>

        <div className="flex-1 sm:hidden" />

        <ThemeToggle />

        <button onClick={() => navigate(user?.role === 'admin' ? '/admin/notifications' : '/notifications')} className="relative rounded-xl p-2 text-muted transition hover:bg-bg-soft hover:text-ink">
          <Bell size={18} />
          {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-bg" />}
        </button>

        <div className="relative">
          <button onClick={() => setMenuOpen((v) => !v)} className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-bg-soft">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-black shadow-glow">
              {user?.initials || 'U'}
            </div>
            <ChevronDown size={16} className="hidden text-muted sm:block" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-2xl border border-border bg-bg-card shadow-soft">
              <div className="border-b border-border px-4 py-3">
                <div className="text-sm font-medium text-ink">{user?.name}</div>
                <div className="text-xs text-muted">{translateOption(user?.role, t)}</div>
              </div>
              <button
                onClick={() => { navigate(user?.role === 'admin' ? '/admin/profile' : '/profile'); setMenuOpen(false); }}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-ink transition hover:bg-bg-soft"
              >
                <User size={14} /> {t('profileSettings')}
              </button>
              <button
                onClick={() => {
                  logout();
                  navigate(user?.role === 'admin' ? '/admin/login' : '/');
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 border-t border-border px-4 py-2.5 text-left text-sm text-red-400 transition hover:bg-bg-soft"
              >
                <LogOut size={14} /> {t('logout')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
