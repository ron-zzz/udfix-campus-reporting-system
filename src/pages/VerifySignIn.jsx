import React, { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Mail, Smartphone } from 'lucide-react';
import AuthShell from '../components/AuthShell.jsx';
import { Field, Input, FormAlert } from '../components/Field.jsx';
import { PageLoader } from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { homePathFor } from '../lib/roles';

// The second sign-in step, after the password: a 6-digit code from the authenticator app
// (if the account has one) or one emailed to the DLSU-D inbox. Either one proves the
// person really has that account.
export default function VerifySignIn() {
  const { user, isLoading, secondFactor, sendEmailCode, verifyEmailCode, verifyTotp, logout } = useAuth();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [method, setMethod] = useState(null); // 'app' | 'email'
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const emailRequested = useRef(false);

  const hasApp = Boolean(secondFactor?.totpFactorId);
  useEffect(() => {
    if (secondFactor && !method) setMethod(hasApp ? 'app' : 'email');
  }, [secondFactor, method, hasApp]);

  const requestCode = async () => {
    setIsSending(true);
    setError('');
    const result = await sendEmailCode();
    setIsSending(false);
    if (result.ok) {
      setSentTo(result.sentTo);
      setCooldown(result.resendAfterSeconds || 60);
    } else {
      setError(result.error);
      if (result.retryAfterSeconds) setCooldown(result.retryAfterSeconds);
    }
  };

  // Email the code as soon as the email option is shown (once, even in StrictMode).
  useEffect(() => {
    if (method === 'email' && !emailRequested.current) {
      emailRequested.current = true;
      void requestCode();
    }
    // requestCode only depends on stable context functions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [method]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (isLoading) return <PageLoader fullScreen label={t('checkingSignIn')} />;
  if (user) return <Navigate to={homePathFor(user.role)} replace />;
  if (!secondFactor) return <Navigate to="/login" replace />;

  const switchMethod = (next) => {
    setMethod(next);
    setCode('');
    setError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    const digits = code.replace(/\D/g, '');
    if (digits.length !== 6) {
      setError(t('enterSixDigitCode'));
      return;
    }
    setIsSubmitting(true);
    setError('');
    const result = method === 'app' ? await verifyTotp(digits) : await verifyEmailCode(digits);
    setIsSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (result.user) {
      addToast(t(result.user.role === 'admin' ? 'adminWelcomeToast' : 'welcomeToast'), 'success');
      navigate(homePathFor(result.user.role), { replace: true });
    }
  };

  const signOut = async () => {
    await logout().catch(() => {});
    navigate('/login', { replace: true });
  };

  return (
    <AuthShell
      title={t('verifyTitle')}
      subtitle={method === 'app' ? t('verifyAppSubtitle') : t('verifyEmailSubtitle', { email: sentTo || secondFactor.email })}
      footer={<button type="button" onClick={signOut} className="link">{t('signOutInstead')}</button>}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormAlert>{error}</FormAlert>
        <Field label={method === 'app' ? t('authenticatorCode') : t('emailCode')}>
          {(props) => (
            <Input
              {...props}
              icon={KeyRound}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              className="tracking-[0.3em]"
            />
          )}
        </Field>
        <button disabled={isSubmitting} type="submit" className="btn btn-primary w-full">
          {isSubmitting ? t('verifying') : t('verifyButton')} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </form>

      <div className="mt-5 space-y-2 border-t border-border pt-4 text-center text-sm">
        {method === 'email' && (
          <button type="button" onClick={requestCode} disabled={isSending || cooldown > 0} className="link disabled:cursor-not-allowed disabled:opacity-50">
            {isSending ? t('sendingCode') : cooldown > 0 ? t('resendCodeIn', { seconds: cooldown }) : t('resendCode')}
          </button>
        )}
        {hasApp && method === 'app' && (
          <button type="button" onClick={() => switchMethod('email')} className="link inline-flex items-center gap-1.5">
            <Mail size={14} aria-hidden="true" /> {t('useEmailCodeInstead')}
          </button>
        )}
        {hasApp && method === 'email' && (
          <div>
            <button type="button" onClick={() => switchMethod('app')} className="link inline-flex items-center gap-1.5">
              <Smartphone size={14} aria-hidden="true" /> {t('useAuthenticatorInstead')}
            </button>
          </div>
        )}
        {method === 'email' && <p className="text-xs text-muted">{t('checkSpamHint')}</p>}
      </div>
    </AuthShell>
  );
}
