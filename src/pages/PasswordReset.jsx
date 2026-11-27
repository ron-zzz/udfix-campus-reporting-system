import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import AuthShell from '../components/AuthShell.jsx';
import { Field, PasswordInput, FormAlert } from '../components/Field.jsx';
import CodeInput from '../components/CodeInput.jsx';
import { PageLoader } from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { MIN_PASSWORD_LENGTH } from '../lib/validation';
import { homePathFor } from '../lib/roles';

// Where a password reset link (/reset-password) or an invite link (/set-password, mode
// "invite") lands. The link signs the person in; they choose a password here, then do the
// second sign-in step like any other sign-in. Accounts with an authenticator app enter its
// code here first (Supabase requires it to change the password), which also completes the
// second step.
export default function PasswordReset({ mode = 'reset' }) {
  const { authUser, isLoading, updatePassword, passwordChangeNeedsAppCode, confirmAppCode } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirm: '', code: '' });
  const [appCode, setAppCode] = useState(null); // { needed, factorId } once checked
  const [signedInUser, setSignedInUser] = useState(null); // set when the app code finished the second step
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isInvite = mode === 'invite';
  const authUserId = authUser?.id;

  useEffect(() => {
    if (!authUserId) return undefined;
    let active = true;
    passwordChangeNeedsAppCode().then((result) => {
      if (!active) return;
      setAppCode({ needed: result.needed, factorId: result.factorId });
      if (!result.ok) setErrors({ form: result.error });
    });
    return () => { active = false; };
    // Checks once per account; passwordChangeNeedsAppCode only reads from Supabase.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUserId]);

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (form.password.length < MIN_PASSWORD_LENGTH) nextErrors.password = t('passwordTooShort', { min: MIN_PASSWORD_LENGTH });
    if (form.password !== form.confirm) nextErrors.confirm = t('passwordsDoNotMatch');
    if (appCode?.needed && form.code.length !== 6) nextErrors.code = t('enterSixDigitCode');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }

    setIsSubmitting(true);
    let profile = signedInUser;
    if (appCode?.needed) {
      const confirmed = await confirmAppCode(appCode.factorId, form.code);
      if (!confirmed.ok) {
        setIsSubmitting(false);
        setErrors({ code: confirmed.error });
        return;
      }
      // Done once: if saving the password fails below, a retry doesn't ask for the code again.
      profile = confirmed.user;
      setSignedInUser(confirmed.user);
      setAppCode({ needed: false, factorId: null });
    }
    const result = await updatePassword(form.password);
    setIsSubmitting(false);
    if (!result.ok) {
      setErrors({ form: result.error });
      return;
    }
    // With the app code, the second step is done; otherwise /verify asks for the emailed code.
    navigate(profile ? homePathFor(profile.role) : '/verify', { replace: true });
  };

  if (isLoading || (authUser && !appCode)) return <PageLoader fullScreen label={t(isInvite ? 'checkingInviteLink' : 'checkingResetLink')} />;

  if (!authUser) {
    return isInvite ? (
      <AuthShell title={t('inviteExpiredTitle')} subtitle={t('inviteExpiredSubtitle')}>
        <Link to="/login" className="btn btn-primary w-full">{t('backToLogin')}</Link>
      </AuthShell>
    ) : (
      <AuthShell title={t('resetExpiredTitle')} subtitle={t('resetExpiredSubtitle')}>
        <Link to="/forgot-password" className="btn btn-primary w-full">{t('requestNewLink')}</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t(isInvite ? 'setPasswordTitle' : 'chooseNewPassword')}
      subtitle={isInvite ? t('setPasswordSubtitle', { email: authUser.email }) : t('chooseNewPasswordSubtitle')}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormAlert>{errors.form}</FormAlert>
        <Field label={t('newPassword')} error={errors.password} hint={t('passwordHint', { min: MIN_PASSWORD_LENGTH })}>
          {(props) => (
            <PasswordInput
              {...props}
              icon={Lock}
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
          )}
        </Field>
        <Field label={t('confirmPassword')} error={errors.confirm}>
          {(props) => (
            <PasswordInput
              {...props}
              icon={Lock}
              autoComplete="new-password"
              value={form.confirm}
              onChange={(event) => setForm({ ...form, confirm: event.target.value })}
            />
          )}
        </Field>
        {appCode?.needed && (
          <CodeInput
            label={t('authenticatorCodeForPassword')}
            value={form.code}
            onChange={(code) => setForm({ ...form, code })}
            error={errors.code}
            hint={t('lostPhoneHint')}
          />
        )}
        <button disabled={isSubmitting} type="submit" className="btn btn-primary w-full">
          {isSubmitting ? t('updating') : t(isInvite ? 'setPasswordButton' : 'updatePassword')}
        </button>
      </form>
    </AuthShell>
  );
}
