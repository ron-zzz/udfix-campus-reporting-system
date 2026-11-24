import React, { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Mail, Smartphone } from 'lucide-react';
import AuthShell from '../components/AuthShell.jsx';
import { FormAlert } from '../components/Field.jsx';
import CodeInput from '../components/CodeInput.jsx';
import { PageLoader } from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { homePathFor } from '../lib/roles';
import { maskEmail } from '../lib/format';

// The subtitle while the emailed code is on its way, after it arrives, or when it couldn't be sent.
const EMAIL_SUBTITLES = {
  sending: 'verifySendingSubtitle',
  sent: 'verifyEmailSubtitle',
  failed: 'verifySendFailedSubtitle',
};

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
  // 'sending' until the server answers, then 'sent' or 'failed'. A failed resend keeps 'sent',
  // because the code that already arrived still works.
  const [emailState, setEmailState] = useState('sending');
  const [isSending, setIsSending] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const emailRequested = useRef(false);
  // The last code checked, so a wrong code isn't checked again until it's changed.
  const lastSubmitted = useRef('');

  const hasApp = Boolean(secondFactor?.totpFactorId);
  // Before the effect below picks a method, render the one it will pick (no flash of the other).
  const activeMethod = method || (hasApp ? 'app' : 'email');
  useEffect(() => {
    if (secondFactor && !method) setMethod(hasApp ? 'app' : 'email');
  }, [secondFactor, method, hasApp]);

  const requestCode = async () => {
    setIsSending(true);
    setError('');
    setEmailState((current) => (current === 'sent' ? current : 'sending'));
    const result = await sendEmailCode();
    setIsSending(false);
    if (result.ok) {
      setSentTo(result.sentTo);
      setEmailState('sent');
      setCooldown(result.resendAfterSeconds || 60);
    } else {
      setError(result.error);
      setEmailState((current) => (current === 'sent' ? current : 'failed'));
      if (result.retryAfterSeconds) setCooldown(result.retryAfterSeconds);
    }
  };

  const submitCode = async (value) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length !== 6) {
      setError(t('enterSixDigitCode'));
      return;
    }
    lastSubmitted.current = digits;
    setIsSubmitting(true);
    setError('');
    const result = activeMethod === 'app' ? await verifyTotp(digits) : await verifyEmailCode(digits);
    setIsSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (!result.user) {
      // The code was accepted, but the session still isn't past this step.
      setError(t('signInNotFinished'));
      return;
    }
    addToast(t(result.user.role === 'admin' ? 'adminWelcomeToast' : 'welcomeToast'), 'success');
    navigate(homePathFor(result.user.role), { replace: true });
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

  // Typing or pasting the 6th digit checks the code straight away; Continue still works too.
  useEffect(() => {
    if (code.length === 6 && !isSubmitting && code !== lastSubmitted.current) void submitCode(code);
    // Runs when the code changes; submitCode reads the current state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  if (isLoading) return <PageLoader fullScreen label={t('checkingSignIn')} />;
  if (user) return <Navigate to={homePathFor(user.role)} replace />;
  if (!secondFactor) return <Navigate to="/login" replace />;

  const switchMethod = (next) => {
    setMethod(next);
    setCode('');
    setError('');
    lastSubmitted.current = '';
  };

  const submit = (event) => {
    event.preventDefault();
    void submitCode(code);
  };

  const signOut = async () => {
    await logout().catch(() => {});
    navigate('/login', { replace: true });
  };

  // Masked the same way before and after sending, so the address doesn't change on screen.
  const email = sentTo || maskEmail(secondFactor.email);

  return (
    <AuthShell
      title={t('verifyTitle')}
      subtitle={activeMethod === 'app' ? t('verifyAppSubtitle') : t(EMAIL_SUBTITLES[emailState], { email })}
      footer={<button type="button" onClick={signOut} className="link">{t('signOutInstead')}</button>}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormAlert>{error}</FormAlert>
        <CodeInput
          key={activeMethod}
          label={activeMethod === 'app' ? t('authenticatorCode') : t('emailCode')}
          value={code}
          onChange={setCode}
          autoFocus
        />
        <button disabled={isSubmitting} type="submit" className="btn btn-primary w-full">
          {isSubmitting ? t('verifying') : t('verifyButton')} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </form>

      <div className="mt-5 space-y-2 border-t border-border pt-4 text-center text-sm">
        {activeMethod === 'email' && (
          <button type="button" onClick={requestCode} disabled={isSending || cooldown > 0} className="link disabled:cursor-not-allowed disabled:opacity-50">
            {isSending ? t('sendingCode') : cooldown > 0 ? t('resendCodeIn', { seconds: cooldown }) : t('resendCode')}
          </button>
        )}
        {hasApp && activeMethod === 'app' && (
          <button type="button" onClick={() => switchMethod('email')} className="link inline-flex items-center gap-1.5">
            <Mail size={14} aria-hidden="true" /> {t('useEmailCodeInstead')}
          </button>
        )}
        {hasApp && activeMethod === 'email' && (
          <div>
            <button type="button" onClick={() => switchMethod('app')} className="link inline-flex items-center gap-1.5">
              <Smartphone size={14} aria-hidden="true" /> {t('useAuthenticatorInstead')}
            </button>
          </div>
        )}
        {activeMethod === 'email' && <p className="text-xs text-muted">{t('checkSpamHint')}</p>}
      </div>
    </AuthShell>
  );
}
