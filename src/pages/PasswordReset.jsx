import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ArrowRight } from 'lucide-react';
import AuthShell from '../components/AuthShell.jsx';
import { Field, PasswordInput, FormAlert } from '../components/Field.jsx';
import { PageLoader } from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { MIN_PASSWORD_LENGTH } from '../lib/validation';
import { homePathFor } from '../lib/roles';

// Where a password reset link (/reset-password) or an invite link (/set-password, mode
// "invite") lands. The link signs the person in; they choose a password here, then do the
// second sign-in step like any other sign-in.
export default function PasswordReset({ mode = 'reset' }) {
  const { authUser, user, secondFactor, isLoading, updatePassword } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isInvite = mode === 'invite';

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (form.password.length < MIN_PASSWORD_LENGTH) nextErrors.password = t('passwordTooShort', { min: MIN_PASSWORD_LENGTH });
    if (form.password !== form.confirm) nextErrors.confirm = t('passwordsDoNotMatch');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setIsSubmitting(true);
    const result = await updatePassword(form.password);
    setIsSubmitting(false);
    if (!result.ok) {
      setErrors({ form: result.error });
      return;
    }
    navigate(secondFactor || !user ? '/verify' : homePathFor(user.role), { replace: true });
  };

  if (isLoading) return <PageLoader fullScreen label={t(isInvite ? 'checkingInviteLink' : 'checkingResetLink')} />;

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
        <button disabled={isSubmitting} type="submit" className="btn btn-primary w-full">
          {isSubmitting ? t('updating') : t(isInvite ? 'setPasswordButton' : 'updatePassword')} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </form>
    </AuthShell>
  );
}
