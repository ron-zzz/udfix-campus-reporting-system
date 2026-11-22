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

export default function AdminLogin() {
  const { adminLogin, authError } = useAuth();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [form, setForm] = useState(() => ({ email: '', password: '', remember: initialRememberMe() }));
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!isDlsudEmail(form.email)) nextErrors.email = t('dlsudEmailOnly');
    if (!form.password) nextErrors.password = t('passwordRequired');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setIsSubmitting(true);
    const result = await adminLogin(form.email, form.password, form.remember);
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

    addToast(t('adminWelcomeToast'), 'success');
    navigate('/admin/dashboard');
  };

  return (
    <AuthShell
      title={t('adminLoginTitle')}
      subtitle={t('adminLoginSubtitle')}
      footer={<>{t('notAnAdmin')} <Link to="/login" className="link">{t('regularLogin')}</Link></>}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormAlert>{errors.form || authError}</FormAlert>
        <Field label={t('adminEmail')} error={errors.email}>
          {(props) => (
            <Input
              {...props}
              icon={Mail}
              type="email"
              autoComplete="username"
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
        <RememberMe checked={form.remember} onChange={(remember) => setForm({ ...form, remember })} />
        <button disabled={isSubmitting} type="submit" className="btn btn-primary w-full">
          {isSubmitting ? t('signingIn') : t('signIn')} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </form>
    </AuthShell>
  );
}
