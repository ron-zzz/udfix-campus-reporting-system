import React, { useState } from 'react';
import { User, Lock, Bell, Palette, Globe, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { LANGUAGES } from '../lib/mockData';

export default function Profile() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [notifSettings, setNotifSettings] = useState({ statusUpdates: true, comments: true, criticalAlerts: true });
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });

  const toggleNotif = (key) => setNotifSettings((s) => ({ ...s, [key]: !s[key] }));

  const changePassword = (e) => {
    e.preventDefault();
    if (!pw.current || !pw.next) return addToast('Please fill in all password fields.', 'warning');
    if (pw.next !== pw.confirm) return addToast('New passwords do not match.', 'warning');
    addToast('Password updated successfully (simulated).', 'success');
    setPw({ current: '', next: '', confirm: '' });
  };

  return (
    <div>
      <PageHeader title="Profile & Settings" subtitle="Manage your account, preferences, and notifications." />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-bg-card border border-border rounded-2xl p-5 h-fit">
          <div className="flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-full bg-brand-500 text-black flex items-center justify-center text-xl font-bold mb-3">
              {user?.initials}
            </div>
            <div className="font-semibold">{user?.name}</div>
            <div className="text-muted text-sm">{user?.email}</div>
            <span className="mt-2 text-xs bg-brand-500/15 text-brand-400 px-2 py-0.5 rounded-full capitalize">{user?.role}</span>
          </div>
          <button
            onClick={() => { logout(); navigate('/'); }}
            className="w-full mt-5 flex items-center justify-center gap-2 border border-red-500/30 text-red-400 hover:bg-red-500/10 py-2.5 rounded-xl text-sm font-medium"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><User size={16} className="text-brand-400"/> User Information</h3>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div><div className="text-muted text-xs mb-1">Full Name</div><div>{user?.name}</div></div>
              <div><div className="text-muted text-xs mb-1">Email</div><div>{user?.email}</div></div>
              <div><div className="text-muted text-xs mb-1">Role</div><div className="capitalize">{user?.role}</div></div>
            </div>
          </div>

          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Globe size={16} className="text-brand-400"/> Preferred Language</h3>
            <div className="flex gap-2">
              {LANGUAGES.map((l) => (
                <button key={l.code} onClick={() => setLang(l.code)} className={`px-3 py-2 rounded-xl border text-sm ${lang === l.code ? 'border-brand-500 bg-brand-500/10 text-brand-400' : 'border-border text-muted hover:bg-bg-soft'}`}>
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Palette size={16} className="text-brand-400"/> Theme Preference</h3>
            <div className="flex gap-2">
              {['dark', 'light'].map((t) => (
                <button key={t} onClick={() => setTheme(t)} className={`px-4 py-2 rounded-xl border text-sm capitalize ${theme === t ? 'border-brand-500 bg-brand-500/10 text-brand-400' : 'border-border text-muted hover:bg-bg-soft'}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Bell size={16} className="text-brand-400"/> Notification Settings</h3>
            <div className="space-y-3">
              {[
                ['statusUpdates', 'Report status updates'],
                ['comments', 'New comments on my reports'],
                ['criticalAlerts', 'Critical report alerts'],
              ].map(([key, label]) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-sm">{label}</span>
                  <button onClick={() => toggleNotif(key)} className={`w-11 h-6 rounded-full relative transition ${notifSettings[key] ? 'bg-brand-600' : 'bg-border'}`}>
                    <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition ${notifSettings[key] ? 'left-5' : 'left-0.5'}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Lock size={16} className="text-brand-400"/> Change Password</h3>
            <form onSubmit={changePassword} className="space-y-3">
              <input type="password" placeholder="Current password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} className="w-full bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
              <input type="password" placeholder="New password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className="w-full bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
              <input type="password" placeholder="Confirm new password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} className="w-full bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
              <button type="submit" className="bg-brand-600 hover:bg-brand-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium">Update Password</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
