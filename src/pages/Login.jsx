import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import AuthShell from '../components/AuthShell.jsx';
import { Field, Input, PasswordInput, FormAlert } from '../components/Field.jsx';
import RememberMe, { initialRememberMe } from '../components/RememberMe.jsx';
import { isDlsudEmail } from '../lib/validation';
import { homePathFor } from '../lib/roles';

export default function Login() {
  const { login, authError } = useAuth();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [form, setForm] = useState(() => ({ email: '', password: '', remember: initialRememberMe() }));
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const email = form.email.trim();
    const nextErrors = {};
    if (!isDlsudEmail(email)) nextErrors.email = t('dlsudEmailOnly');
    if (!form.password) nextErrors.password = t('passwordRequired');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setIsSubmitting(true);
    const result = await login(email, form.password, form.remember);
    setIsSubmitting(false);
    if (!result.ok) {
      setErrors({ form: result.error });
      return;
    }
    // Second sign-in step: a code by email or from an authenticator app.
    if (result.needsSecondFactor) {
      navigate('/verify');
      return;
    }
    addToast(t('welcomeToast'), 'success');
    navigate(homePathFor(result.user.role));
  };

  return (
    <AuthShell
      title={t('loginTitle')}
      subtitle={t('loginSubtitle')}
      // No registration: admins add accounts in Supabase (DLSU-D emails only).
      footer={t('accountsAddedByFmo')}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormAlert>{errors.form || authError}</FormAlert>
        <Field label={t('emailAddress')} error={errors.email}>
          {(props) => (
            <Input
              {...props}
              icon={Mail}
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="abc1234@dlsud.edu.ph"
            />
          )}
        </Field>
        <Field label={t('password')} error={errors.password}>
          {(props) => (
            <PasswordInput
              {...props}
              icon={Lock}
              autoComplete="current-password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              placeholder={t('passwordPlaceholder')}
            />
          )}
        </Field>
        <div className="flex items-start justify-between gap-4">
          <RememberMe checked={form.remember} onChange={(remember) => setForm({ ...form, remember })} />
          <Link to="/forgot-password" className="link shrink-0 text-sm">{t('forgotPassword')}</Link>
        </div>
        <button disabled={isSubmitting} type="submit" className="btn btn-primary w-full">
          {isSubmitting ? t('signingIn') : t('signIn')} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </form>

      <p className="mt-6 border-t border-border pt-5 text-center text-sm text-muted">
        {t('adminQuestion')} <Link to="/admin/login" className="link">{t('adminLoginLink')}</Link>
      </p>
    </AuthShell>
  );
}
