import React, { useEffect, useId, useState } from 'react';
import { User, Lock, Bell, Globe, LogOut } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import Switch from '../components/Switch.jsx';
import { Field, PasswordInput, FormAlert } from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { LANGUAGES } from '../lib/mockData';
import { MIN_PASSWORD_LENGTH } from '../lib/validation';
import useSignOut from '../lib/useSignOut';
import { accountLabel } from '../lib/roles';
import TwoStepSettings from '../components/TwoStepSettings.jsx';
import CodeInput from '../components/CodeInput.jsx';

// Students get notifications about their own reports; admins get alerts about Severe reports.
const NOTIFICATION_OPTIONS = [
  { key: 'statusUpdates', label: 'reportStatusUpdates', hint: 'statusUpdatesHint', roles: ['student'] },
  { key: 'comments', label: 'newComments', hint: 'commentsHint', roles: ['student'] },
  { key: 'severeReports', label: 'criticalAlerts', hint: 'severeReportsHint', roles: ['admin'] },
];

export default function Profile() {
  const { user, changePassword, updateNotificationPreference, passwordChangeNeedsAppCode, confirmAppCode } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { addToast } = useToast();
  const signOut = useSignOut();
  const notificationIds = useId();
  const [savingPref, setSavingPref] = useState(null);
  const notificationOptions = NOTIFICATION_OPTIONS.filter((option) => option.roles.includes(user?.role));

  const togglePreference = async (key, value) => {
    setSavingPref(key);
    const result = await updateNotificationPreference(key, value);
    setSavingPref(null);
    if (!result.ok) addToast(t('notificationPreferenceFailed', { error: result.error }), 'error');
  };

  const [pw, setPw] = useState({ current: '', next: '', confirm: '', code: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);
  // Accounts with an authenticator app need its code to change the password, unless this
  // sign-in already used it. Checked on load, and again on submit (the app can be set up
  // or removed further down this page).
  const [needsAppCode, setNeedsAppCode] = useState(false);

  useEffect(() => {
    let active = true;
    passwordChangeNeedsAppCode().then((result) => { if (active) setNeedsAppCode(result.needed); });
    return () => { active = false; };
    // Runs once; passwordChangeNeedsAppCode only reads from Supabase.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitPasswordChange = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!pw.current) nextErrors.current = t('currentPasswordRequired');
    if (pw.next.length < MIN_PASSWORD_LENGTH) nextErrors.next = t('passwordTooShort', { min: MIN_PASSWORD_LENGTH });
    if (pw.next !== pw.confirm) nextErrors.confirm = t('passwordsDoNotMatch');
    if (needsAppCode && pw.code.length !== 6) nextErrors.code = t('enterSixDigitCode');
    setPwErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSavingPassword(true);
    const check = await passwordChangeNeedsAppCode();
    if (check.needed) {
      if (!needsAppCode) {
        // The authenticator was set up after this page loaded: ask for its code now.
        setSavingPassword(false);
        setNeedsAppCode(true);
        setPwErrors({ code: t('enterSixDigitCode') });
        return;
      }
      const confirmed = await confirmAppCode(check.factorId, pw.code);
      if (!confirmed.ok) {
        setSavingPassword(false);
        setPwErrors({ code: confirmed.error });
        return;
      }
    }
    setNeedsAppCode(false);
    const result = await changePassword(pw.current, pw.next);
    setSavingPassword(false);
    if (!result.ok) {
      setPwErrors({ form: result.error });
      return;
    }
    addToast(t('passwordUpdated'), 'success');
    setPw({ current: '', next: '', confirm: '', code: '' });
  };

  return (
    <div>
      <PageHeader title={t('profileSettings')} subtitle={t('settingsSubtitle')} />

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card h-fit p-5" aria-label={t('userInformation')}>
          <div className="flex flex-col items-center text-center">
            <span aria-hidden="true" className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-brand-600 text-xl font-bold text-white">
              {user?.initials}
            </span>
            <div className="font-semibold">{user?.name}</div>
            <div className="break-all text-sm text-muted">{user?.email}</div>
            <span className="mt-2 rounded-full bg-brand-500/15 px-2 py-0.5 text-xs text-accent">{translateOption(accountLabel(user), t)}</span>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="btn mt-5 w-full border border-red-500/30 text-danger hover:bg-red-500/10"
          >
            <LogOut size={14} aria-hidden="true" /> {t('logout')}
          </button>
        </section>

        <div className="space-y-6 lg:col-span-2">
          <section className="card p-5">
            <h2 className="mb-4 flex items-center gap-2 font-semibold"><User size={16} className="text-accent" aria-hidden="true" /> {t('userInformation')}</h2>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div><dt className="mb-1 text-xs text-muted">{t('fullName')}</dt><dd>{user?.name}</dd></div>
              <div><dt className="mb-1 text-xs text-muted">{t('email')}</dt><dd className="break-all">{user?.email}</dd></div>
              <div><dt className="mb-1 text-xs text-muted">{t('role')}</dt><dd>{translateOption(accountLabel(user), t)}</dd></div>
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="mb-4 flex items-center gap-2 font-semibold"><Globe size={16} className="text-accent" aria-hidden="true" /> {t('preferredLanguage')}</h2>
            <div role="group" aria-label={t('preferredLanguage')} className="flex gap-2">
              {LANGUAGES.map((language) => (
                <button
                  key={language.code}
                  type="button"
                  aria-pressed={lang === language.code}
                  onClick={() => setLang(language.code)}
                  className={`rounded-xl border px-3 py-2 text-sm transition ${
                    lang === language.code ? 'border-brand-500 bg-brand-500/10 font-medium text-accent' : 'border-border text-muted hover:bg-bg-soft hover:text-ink'
                  }`}
                >
                  {language.label}
                </button>
              ))}
            </div>
          </section>

          {notificationOptions.length > 0 && (
            <section className="card p-5">
              <h2 className="mb-1 flex items-center gap-2 font-semibold"><Bell size={16} className="text-accent" aria-hidden="true" /> {t('notificationSettings')}</h2>
              <p className="mb-4 text-sm text-muted">{t('notificationSettingsDescription')}</p>
              <ul className="space-y-4">
                {notificationOptions.map(({ key, label, hint }) => {
                  const labelId = `${notificationIds}-${key}-label`;
                  const hintId = `${notificationIds}-${key}-hint`;
                  return (
                    <li key={key} className="flex items-center justify-between gap-4">
                      <div>
                        <div id={labelId} className="text-sm font-medium text-ink">{t(label)}</div>
                        <div id={hintId} className="text-xs text-muted">{t(hint)}</div>
                      </div>
                      <Switch
                        checked={user?.notificationPrefs?.[key] !== false}
                        onChange={(value) => togglePreference(key, value)}
                        labelledBy={labelId}
                        describedBy={hintId}
                        disabled={savingPref === key}
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section className="card p-5">
            <h2 className="mb-4 flex items-center gap-2 font-semibold"><Lock size={16} className="text-accent" aria-hidden="true" /> {t('changePassword')}</h2>
            <form onSubmit={submitPasswordChange} noValidate className="max-w-md space-y-4">
              <FormAlert>{pwErrors.form}</FormAlert>
              <Field label={t('currentPassword')} error={pwErrors.current}>
                {(props) => (
                  <PasswordInput {...props} autoComplete="current-password" value={pw.current} onChange={(event) => setPw({ ...pw, current: event.target.value })} />
                )}
              </Field>
              <Field label={t('newPassword')} error={pwErrors.next} hint={t('passwordHint', { min: MIN_PASSWORD_LENGTH })}>
                {(props) => (
                  <PasswordInput {...props} autoComplete="new-password" value={pw.next} onChange={(event) => setPw({ ...pw, next: event.target.value })} />
                )}
              </Field>
              <Field label={t('confirmNewPassword')} error={pwErrors.confirm}>
                {(props) => (
                  <PasswordInput {...props} autoComplete="new-password" value={pw.confirm} onChange={(event) => setPw({ ...pw, confirm: event.target.value })} />
                )}
              </Field>
              {needsAppCode && (
                <CodeInput
                  label={t('authenticatorCodeForPassword')}
                  value={pw.code}
                  onChange={(code) => setPw({ ...pw, code })}
                  error={pwErrors.code}
                  hint={t('lostPhoneHint')}
                />
              )}
              <button type="submit" disabled={savingPassword} className="btn btn-primary">
                {savingPassword ? t('updating') : t('updatePassword')}
              </button>
            </form>
          </section>

          <TwoStepSettings />
        </div>
      </div>
    </div>
  );
}
