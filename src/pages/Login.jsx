import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Mail, Lock, Smartphone } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import AuthShell from '../components/AuthShell.jsx';
import { Field, Input, PasswordInput, FormAlert } from '../components/Field.jsx';
import CodeInput from '../components/CodeInput.jsx';
import Collapse from '../components/Collapse.jsx';
import CrossFade from '../components/CrossFade.jsx';
import { PageLoader } from '../components/Spinner.jsx';
import RememberMe, { initialRememberMe } from '../components/RememberMe.jsx';
import { isValidEmail } from '../lib/validation';
import { homePathFor } from '../lib/roles';
import { base, fade } from '../lib/transitions';

// The ways to sign in, as tabs above the form.
const METHODS = [
  { mode: 'password', icon: Lock, label: 'methodPassword' },
  { mode: 'code', icon: Mail, label: 'methodEmailCode' },
  { mode: 'app', icon: Smartphone, label: 'methodApp' },
];

// Three ways to sign in:
// - 'password': then the second step on /verify (emailed code or authenticator app).
// - 'code': a 6-digit code emailed to the DLSU-D inbox (first the email, then the code).
// - 'app': the email and the code from the authenticator app.
// Both codes also count as the second step, so they lead straight to the dashboard.
export default function Login() {
  const { user, secondFactor, isLoading, login, sendLoginCode, loginWithCode, loginWithAuthenticator, authError } = useAuth();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  // The tab pill slides between methods unless the person prefers reduced motion.
  const reduceMotion = useReducedMotion();
  const [form, setForm] = useState(() => ({ email: '', password: '', remember: initialRememberMe() }));
  const [mode, setMode] = useState('password'); // 'password' | 'code' | 'app'
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  // Bumped to clear and refocus the code boxes after a wrong authenticator code.
  const [codeRound, setCodeRound] = useState(0);
  const [sentTo, setSentTo] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [errors, setErrors] = useState({});
  const [isSending, setIsSending] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // The last code checked, so a wrong code isn't checked again until it's changed.
  const lastSubmitted = useRef('');

  const finish = (result) => {
    // Second sign-in step after the password: a code by email or from an authenticator app.
    if (result.needsSecondFactor) {
      navigate('/verify');
      return;
    }
    if (!result.user) {
      setErrors({ form: t('signInNotFinished') });
      return;
    }
    addToast(t(result.user.role === 'admin' ? 'adminWelcomeToast' : 'welcomeToast'), 'success');
    navigate(homePathFor(result.user.role));
  };

  const submitPassword = async () => {
    const email = form.email.trim();
    const nextErrors = {};
    if (!isValidEmail(email)) nextErrors.email = t('enterValidEmail');
    if (!form.password) nextErrors.password = t('passwordRequired');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }

    setIsSubmitting(true);
    const result = await login(email, form.password, form.remember);
    setIsSubmitting(false);
    if (!result.ok) {
      setErrors({ form: result.error });
      return;
    }
    finish(result);
  };

  const requestCode = async () => {
    const email = form.email.trim();
    if (!isValidEmail(email)) {
      setErrors({ email: t('enterValidEmail') });
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }
    setErrors({});
    setIsSending(true);
    const result = await sendLoginCode(email);
    setIsSending(false);
    if (!result.ok) {
      setErrors({ form: result.error });
      if (result.retryAfterSeconds) setCooldown(result.retryAfterSeconds);
      return;
    }
    setSentTo(result.sentTo);
    setCooldown(result.resendAfterSeconds || 60);
    setCodeSent(true);
  };

  // The emailed code (mode 'code') or the authenticator app's code (mode 'app').
  const submitCode = async (value) => {
    const digits = value.replace(/\D/g, '');
    if (mode === 'app' && !isValidEmail(form.email.trim())) {
      setErrors({ email: t('enterValidEmail') });
      return;
    }
    if (digits.length !== 6) {
      setErrors({ code: t('enterSixDigitCode') });
      return;
    }
    lastSubmitted.current = digits;
    setErrors({});
    setIsSubmitting(true);
    const result = mode === 'app'
      ? await loginWithAuthenticator(form.email, digits, form.remember)
      : await loginWithCode(form.email, digits, form.remember);
    setIsSubmitting(false);
    if (!result.ok) {
      setErrors({ code: result.error });
      // App codes change every 30 seconds: clear the boxes for the next one.
      if (mode === 'app') {
        setCode('');
        lastSubmitted.current = '';
        setCodeRound((round) => round + 1);
      }
      return;
    }
    finish(result);
  };

  // Typing or pasting the 6th digit checks the code straight away; the button still works too.
  useEffect(() => {
    if (code.length === 6 && !isSubmitting && code !== lastSubmitted.current) void submitCode(code);
    // Runs when the code changes; submitCode reads the current state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const switchTo = (nextMode) => {
    setMode(nextMode);
    setCodeSent(false);
    setCode('');
    setCodeRound(0);
    setErrors({});
    lastSubmitted.current = '';
  };

  const submit = (event) => {
    event.preventDefault();
    if (mode === 'password') void submitPassword();
    else if (mode === 'code' && !codeSent) void requestCode();
    else void submitCode(code);
  };

  let subtitle = t('loginSubtitle');
  if (mode === 'code') subtitle = codeSent ? t('codeSentSubtitle', { email: sentTo }) : t('codeLoginSubtitle');
  if (mode === 'app') subtitle = t('appLoginSubtitle');

  let buttonLabel = isSubmitting ? t('signingIn') : t('signIn');
  if (mode === 'code') {
    buttonLabel = codeSent
      ? (isSubmitting ? t('verifying') : t('verifyButton'))
      : (isSending ? t('sendingCode') : t('sendCode'));
  }

  const showCodeInput = codeSent || mode === 'app';
  // While it slides closed, the alert keeps showing its last message (Collapse keeps the
  // last rendered content until it has closed).
  const alertText = errors.form || authError;

  // A saved "Remember me" session reopens here (restored tab, bookmark): go straight in.
  // Not while signing in, so finish() can show the welcome toast and navigate itself.
  if (isLoading) return <PageLoader fullScreen label={t('checkingSignIn')} />;
  if (!isSubmitting && user) return <Navigate to={homePathFor(user.role)} replace />;
  if (!isSubmitting && secondFactor) return <Navigate to="/verify" replace />;

  // One sign-in page for everyone: admins land on the admin dashboard, everyone else on theirs.
  return (
    <AuthShell
      title={t('loginTitle')}
      subtitle={subtitle}
      documentTitle={t('signIn')}
      // No registration: admins add accounts in Supabase (DLSU-D emails only).
      footer={t('accountsAddedByFmo')}
    >
      <div role="group" aria-label={t('signInMethod')} className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-bg-soft p-1">
        {METHODS.map(({ mode: key, icon: Icon, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={mode === key}
            onClick={() => { if (key !== mode) switchTo(key); }}
            className={`relative min-h-[2.5rem] rounded-lg px-2 py-1.5 text-center text-xs font-medium leading-tight transition-colors sm:text-sm ${
              mode === key ? 'text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {/* One white pill that glides to the selected tab. */}
            {mode === key && (
              <motion.span
                layoutId="login-method-pill"
                aria-hidden="true"
                // Same timing as the fields collapsing below, so the whole card moves together.
                transition={reduceMotion ? { duration: 0 } : base}
                className="absolute inset-0 rounded-lg bg-bg-card shadow-soft ring-1 ring-border"
              />
            )}
            {/* z-10: the pill is drawn in the new tab, so moving right it would cover the old tab's label. */}
            <span className="relative z-10 flex items-center justify-center gap-1.5">
              <Icon size={15} aria-hidden="true" className="hidden shrink-0 min-[380px]:block" />
              {t(label)}
            </span>
          </button>
        ))}
      </div>

      {/* Each block that comes and goes with the method is a Collapse, with its spacing inside
          (pb-4), so fields grow and shrink smoothly and the card's height eases instead of
          snapping. */}
      <form onSubmit={submit} noValidate>
        <Collapse open={Boolean(alertText)} className="pb-4">
          <FormAlert>{alertText}</FormAlert>
        </Collapse>
        <Collapse open={!codeSent} className="pb-4">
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
        </Collapse>
        <Collapse open={mode === 'password'} className="pb-4">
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
        </Collapse>
        <Collapse open={showCodeInput} className="pb-4">
          <CodeInput
            key={`${mode}-${codeRound}`}
            label={t(mode === 'app' ? 'authenticatorCode' : 'emailCode')}
            value={code}
            onChange={setCode}
            error={errors.code}
            autoFocus={codeSent || codeRound > 0}
          />
        </Collapse>
        <Collapse open={!codeSent} className="pb-4">
          <div className="flex items-start justify-between gap-4">
            <RememberMe checked={form.remember} onChange={(remember) => setForm({ ...form, remember })} />
            <AnimatePresence initial={false}>
              {mode === 'password' && (
                <motion.span key="forgot" {...fade} className="shrink-0">
                  <Link to="/forgot-password" className="link text-sm">{t('forgotPassword')}</Link>
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </Collapse>
        <button disabled={isSubmitting || isSending} type="submit" className="btn btn-primary w-full">
          <CrossFade id={buttonLabel} className="justify-items-center">{buttonLabel}</CrossFade>
        </button>
      </form>

      <Collapse open={codeSent} className="pt-5">
        <div className="space-y-2 border-t border-border pt-4 text-center text-sm">
          <div>
            <button type="button" onClick={requestCode} disabled={isSending || cooldown > 0} className="link disabled:cursor-not-allowed disabled:opacity-50">
              {isSending ? t('sendingCode') : cooldown > 0 ? t('resendCodeIn', { seconds: cooldown }) : t('resendCode')}
            </button>
          </div>
          <div>
            <button type="button" onClick={() => switchTo('code')} className="link">{t('useDifferentEmail')}</button>
          </div>
          <p className="text-xs text-muted">{t('checkSpamHint')}</p>
        </div>
      </Collapse>
    </AuthShell>
  );
}
