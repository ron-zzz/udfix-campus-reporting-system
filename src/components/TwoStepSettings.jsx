import React, { useEffect, useState } from 'react';
import { KeyRound, Mail, ShieldCheck, Smartphone } from 'lucide-react';
import { Field, Input, FormAlert } from './Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

function CodeInput({ label, value, onChange }) {
  return (
    <Field label={label}>
      {(props) => (
        <Input
          {...props}
          icon={KeyRound}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="123456"
          className="tracking-[0.3em]"
        />
      )}
    </Field>
  );
}

// Profile section for the second sign-in step. The email code always works; an
// authenticator app (Supabase TOTP) can be set up as the alternative.
export default function TwoStepSettings() {
  const { getTotpFactor, enrollTotp, confirmTotp, cancelTotpSetup, removeTotp } = useAuth();
  const { t } = useLanguage();
  const { addToast } = useToast();
  const [factor, setFactor] = useState(undefined); // undefined while loading, null when not set up
  const [setup, setSetup] = useState(null); // { factorId, qrCode, secret } while setting up
  const [isRemoving, setIsRemoving] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const loadFactor = async () => {
    const result = await getTotpFactor();
    setFactor(result.ok ? result.factor : null);
    if (!result.ok) setError(result.error);
  };

  useEffect(() => {
    void loadFactor();
    // Runs once; getTotpFactor only reads from Supabase.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = () => {
    setCode('');
    setError('');
    setIsBusy(false);
  };

  const startSetup = async () => {
    reset();
    setIsBusy(true);
    const result = await enrollTotp();
    setIsBusy(false);
    if (result.ok) setSetup(result);
    else setError(result.error);
  };

  const cancelSetup = async () => {
    if (setup) await cancelTotpSetup(setup.factorId);
    setSetup(null);
    reset();
  };

  const finishSetup = async (event) => {
    event.preventDefault();
    if (code.length !== 6) return setError(t('enterSixDigitCode'));
    setIsBusy(true);
    const result = await confirmTotp(setup.factorId, code);
    setIsBusy(false);
    if (!result.ok) return setError(result.error);
    setSetup(null);
    reset();
    addToast(t('authenticatorAdded'), 'success');
    return loadFactor();
  };

  const finishRemoval = async (event) => {
    event.preventDefault();
    if (code.length !== 6) return setError(t('enterSixDigitCode'));
    setIsBusy(true);
    const result = await removeTotp(factor.id, code);
    setIsBusy(false);
    if (!result.ok) return setError(result.error);
    setIsRemoving(false);
    reset();
    addToast(t('authenticatorRemoved'), 'success');
    return loadFactor();
  };

  return (
    <section className="card p-5">
      <h2 className="mb-1 flex items-center gap-2 font-semibold">
        <ShieldCheck size={16} className="text-accent" aria-hidden="true" /> {t('twoStepTitle')}
      </h2>
      <p className="mb-4 text-sm text-muted">{t('twoStepIntro')}</p>

      <ul className="space-y-3 text-sm">
        <li className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2"><Mail size={16} className="text-muted" aria-hidden="true" /> {t('emailCode')}</span>
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-300">{t('alwaysOn')}</span>
        </li>
        <li className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2"><Smartphone size={16} className="text-muted" aria-hidden="true" /> {t('authenticatorApp')}</span>
          {factor === undefined ? (
            <span className="text-xs text-muted">{t('loading')}</span>
          ) : factor ? (
            !isRemoving && (
              <button type="button" onClick={() => { reset(); setIsRemoving(true); }} className="btn btn-sm btn-ghost text-danger">
                {t('removeAuthenticator')}
              </button>
            )
          ) : (
            !setup && (
              <button type="button" onClick={startSetup} disabled={isBusy} className="btn btn-sm btn-secondary">
                {t('setUpAuthenticator')}
              </button>
            )
          )}
        </li>
      </ul>

      {!setup && !isRemoving && <div className="mt-3"><FormAlert>{error}</FormAlert></div>}

      {setup && (
        <form onSubmit={finishSetup} noValidate className="mt-4 max-w-md space-y-4 border-t border-border pt-4">
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
            <li>{t('authenticatorStep1')}</li>
            <li>{t('authenticatorStep2')}</li>
            <li>{t('authenticatorStep3')}</li>
          </ol>
          {/* White background so the QR code scans in dark mode too. */}
          <img src={setup.qrCode} alt={t('authenticatorQrAlt')} className="h-44 w-44 rounded-xl bg-white p-2" />
          <p className="text-xs text-muted">
            {t('authenticatorSecretHint')} <code className="select-all break-all rounded bg-bg-soft px-1.5 py-0.5 font-mono text-ink">{setup.secret}</code>
          </p>
          <FormAlert>{error}</FormAlert>
          <CodeInput label={t('authenticatorCode')} value={code} onChange={setCode} />
          <div className="flex gap-2">
            <button type="submit" disabled={isBusy} className="btn btn-primary">{isBusy ? t('verifying') : t('turnOnAuthenticator')}</button>
            <button type="button" onClick={cancelSetup} className="btn btn-ghost">{t('cancel')}</button>
          </div>
        </form>
      )}

      {isRemoving && (
        <form onSubmit={finishRemoval} noValidate className="mt-4 max-w-md space-y-4 border-t border-border pt-4">
          <p className="text-sm text-muted">{t('removeAuthenticatorHint')}</p>
          <FormAlert>{error}</FormAlert>
          <CodeInput label={t('authenticatorCode')} value={code} onChange={setCode} />
          <div className="flex gap-2">
            <button type="submit" disabled={isBusy} className="btn btn-primary">{isBusy ? t('verifying') : t('removeAuthenticator')}</button>
            <button type="button" onClick={() => { setIsRemoving(false); reset(); }} className="btn btn-ghost">{t('cancel')}</button>
          </div>
        </form>
      )}
    </section>
  );
}
