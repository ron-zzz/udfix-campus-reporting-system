import React, { useState } from 'react';
import { User, Lock, Bell, Globe, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { LANGUAGES } from '../lib/mockData';

export default function Profile() {
  const { user, logout, changePassword } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [notifSettings, setNotifSettings] = useState({ statusUpdates: true, comments: true, criticalAlerts: true });
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });

  const toggleNotif = (key) => setNotifSettings((s) => ({ ...s, [key]: !s[key] }));

  const submitPasswordChange = async (e) => {
    e.preventDefault();
    if (!pw.current || !pw.next || !pw.confirm) return addToast(t('fillPasswordFields'), 'warning');
    if (pw.next !== pw.confirm) return addToast(t('passwordsDoNotMatch'), 'warning');
    if (pw.next.length < 8) return addToast('New password must be at least 8 characters.', 'warning');
    const result = await changePassword(pw.current, pw.next);
    if (!result.ok) return addToast(`Could not update password: ${result.error}`, 'error');
    addToast(t('passwordUpdated'), 'success');
    setPw({ current: '', next: '', confirm: '' });
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (error) {
      addToast(`Could not sign out: ${error.message}`, 'error');
    }
  };

  return (
    <div>
      <PageHeader title={t('profileSettings')} subtitle={t('settingsSubtitle')} />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-bg-card border border-border rounded-2xl p-5 h-fit">
          <div className="flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-full bg-brand-500 text-black flex items-center justify-center text-xl font-bold mb-3">
              {user?.initials}
            </div>
            <div className="font-semibold">{user?.name}</div>
            <div className="text-muted text-sm">{user?.email}</div>
            <span className="mt-2 text-xs bg-brand-500/15 text-brand-400 px-2 py-0.5 rounded-full capitalize">{translateOption(user?.role, t)}</span>
          </div>
          <button
            onClick={handleLogout}
            className="w-full mt-5 flex items-center justify-center gap-2 border border-red-500/30 text-red-400 hover:bg-red-500/10 py-2.5 rounded-xl text-sm font-medium"
          >
            <LogOut size={14} /> {t('logout')}
          </button>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><User size={16} className="text-brand-400"/> {t('userInformation')}</h3>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div><div className="text-muted text-xs mb-1">{t('fullName')}</div><div>{user?.name}</div></div>
              <div><div className="text-muted text-xs mb-1">{t('email')}</div><div>{user?.email}</div></div>
              <div><div className="text-muted text-xs mb-1">{t('role')}</div><div>{translateOption(user?.role, t)}</div></div>
            </div>
          </div>

          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Globe size={16} className="text-brand-400"/> {t('preferredLanguage')}</h3>
            <div className="flex gap-2">
              {LANGUAGES.map((l) => (
                <button key={l.code} onClick={() => setLang(l.code)} className={`px-3 py-2 rounded-xl border text-sm ${lang === l.code ? 'border-brand-500 bg-brand-500/10 text-brand-400' : 'border-border text-muted hover:bg-bg-soft'}`}>
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Bell size={16} className="text-brand-400"/> {t('notificationSettings')}</h3>
            <div className="space-y-3">
              {[
                ['statusUpdates', t('reportStatusUpdates')],
                ['comments', t('newComments')],
                ['criticalAlerts', t('criticalAlerts')],
              ].map(([key, label]) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-sm">{label}</span>
                  <button aria-label={label} aria-pressed={notifSettings[key]} onClick={() => toggleNotif(key)} className={`w-11 h-6 rounded-full relative transition ${notifSettings[key] ? 'bg-brand-600' : 'bg-border'}`}>
                    <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition ${notifSettings[key] ? 'left-5' : 'left-0.5'}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Lock size={16} className="text-brand-400"/> {t('changePassword')}</h3>
            <form onSubmit={submitPasswordChange} className="space-y-3">
              <input type="password" placeholder={t('currentPassword')} value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} className="w-full bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
              <input type="password" placeholder={t('newPassword')} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className="w-full bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
              <input type="password" placeholder={t('confirmNewPassword')} value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} className="w-full bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
              <button type="submit" className="bg-brand-600 hover:bg-brand-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium">{t('updatePassword')}</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
