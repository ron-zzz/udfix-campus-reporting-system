import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Sun, Moon, Bell, ChevronDown, Menu, LogOut, User, Globe } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { LANGUAGES } from '../lib/mockData';

export default function Topbar({ onMenuClick }) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout, loginAsRole } = useAuth();
  const { lang, setLang } = useLanguage();
  const { notifications } = useReports();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div className="h-16 border-b border-border flex items-center gap-3 px-4 sm:px-6 bg-bg sticky top-0 z-30">
      <button className="lg:hidden text-muted hover:text-white" onClick={onMenuClick}>
        <Menu size={22} />
      </button>
      <div className="hidden sm:flex items-center gap-2 flex-1 max-w-md">
        <div className="relative w-full">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            placeholder="Search reports, buildings, categories..."
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const route = user?.role === 'admin' ? '/admin/reports' : '/report-tracking';
                navigate(`${route}?q=${encodeURIComponent(e.target.value)}`);
              }
            }}
            className="w-full bg-bg-soft border border-border rounded-xl pl-9 pr-3 py-2 text-sm outline-none focus:border-brand-500"
          />
        </div>
      </div>
      <div className="flex-1 sm:hidden" />

      <div className="relative">
        <button onClick={() => setLangOpen((v) => !v)} className="p-2 rounded-lg hover:bg-bg-soft text-muted hover:text-white flex items-center gap-1">
          <Globe size={18} />
        </button>
        {langOpen && (
          <div className="absolute right-0 mt-2 w-40 bg-bg-card border border-border rounded-xl shadow-lg overflow-hidden z-40">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                onClick={() => { setLang(l.code); setLangOpen(false); }}
                className={`w-full text-left px-4 py-2 text-sm hover:bg-bg-soft ${lang === l.code ? 'text-brand-400' : ''}`}
              >
                {l.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-bg-soft text-muted hover:text-white">
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <button onClick={() => navigate(user?.role === 'admin' ? '/admin/notifications' : '/notifications')} className="relative p-2 rounded-lg hover:bg-bg-soft text-muted hover:text-white">
        <Bell size={18} />
        {unread > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />}
      </button>

      <div className="relative">
        <button onClick={() => setMenuOpen((v) => !v)} className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-brand-500 text-black flex items-center justify-center text-xs font-bold">
            {user?.initials || 'U'}
          </div>
          <ChevronDown size={16} className="text-muted hidden sm:block" />
        </button>
        {menuOpen && (
          <div className="absolute right-0 mt-2 w-56 bg-bg-card border border-border rounded-xl shadow-lg overflow-hidden z-40">
            <div className="px-4 py-3 border-b border-border">
              <div className="font-medium text-sm">{user?.name}</div>
              <div className="text-xs text-muted capitalize">{user?.role}</div>
            </div>
            <button
              onClick={() => { navigate(user?.role === 'admin' ? '/admin/profile' : '/profile'); setMenuOpen(false); }}
              className="w-full flex items-center gap-2 text-left px-4 py-2.5 text-sm hover:bg-bg-soft"
            >
              <User size={14} /> Profile & Settings
            </button>
            <div className="px-4 py-2 border-t border-border">
              <div className="text-xs text-muted mb-1">Switch role (demo)</div>
              <div className="flex gap-1">
                {['student', 'admin', 'facilities'].map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      loginAsRole(r);
                      setMenuOpen(false);
                      navigate(r === 'admin' ? '/admin/dashboard' : r === 'facilities' ? '/facilities-dashboard' : '/dashboard');
                    }}
                    className={`px-2 py-1 rounded-lg text-xs border ${user?.role === r ? 'border-brand-500 text-brand-400' : 'border-border text-muted'}`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={() => {
                logout();
                navigate(user?.role === 'admin' ? '/admin/login' : '/');
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2 text-left px-4 py-2.5 text-sm text-red-400 hover:bg-bg-soft border-t border-border"
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
