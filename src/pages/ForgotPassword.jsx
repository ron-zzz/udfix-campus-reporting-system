import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2 } from 'lucide-react';
import AuthShell from '../components/AuthShell.jsx';
import { Field, Input, FormAlert } from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { isValidEmail } from '../lib/validation';

export default function ForgotPassword() {
  const { requestPasswordReset } = useAuth();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!isValidEmail(email)) {
      setError(t('enterValidEmail'));
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }
    setError('');
    setFormError('');
    setIsSubmitting(true);
    const result = await requestPasswordReset(email);
    setIsSubmitting(false);
    if (result.ok) setSent(true);
    else setFormError(result.error);
  };

  return (
    <AuthShell title={t('resetTitle')} subtitle={sent ? undefined : t('resetSubtitle')}>
      {sent ? (
        <div className="py-4 text-center" role="status">
          <span aria-hidden="true" className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-500/15 text-accent">
            <CheckCircle2 size={22} />
          </span>
          <p ref={(node) => node?.focus()} tabIndex={-1} className="font-medium focus:outline-none">{t('checkInbox')}</p>
          <p className="mt-1 text-sm text-muted">{t('resetSentBody', { email: email.trim() })}</p>
          <Link to="/login" className="link mt-5 inline-block text-sm">{t('backToLogin')}</Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <FormAlert>{formError}</FormAlert>
          <Field label={t('emailAddress')} error={error}>
            {(props) => (
              <Input
                {...props}
                icon={Mail}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="abc1234@dlsud.edu.ph"
              />
            )}
          </Field>
          <button disabled={isSubmitting} type="submit" className="btn btn-primary w-full">
            {isSubmitting ? t('sending') : t('sendResetLink')}
          </button>
          <p className="text-center text-sm">
            <Link to="/login" className="link">{t('backToLogin')}</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
