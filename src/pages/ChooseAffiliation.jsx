import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import AuthShell from '../components/AuthShell.jsx';
import { FormAlert } from '../components/Field.jsx';
import { AFFILIATIONS } from '../lib/roles';
import useSignOut from '../lib/useSignOut';

// One-time step for accounts created through Microsoft (ProtectedLayout shows it until
// it's done): pick the Student / Faculty / Staff label. It's display-only, since all
// three have the same access, and only an admin can change it afterwards (SQL Editor).
export default function ChooseAffiliation() {
  const { user, confirmAffiliation } = useAuth();
  const { t } = useLanguage();
  const signOut = useSignOut();
  const [affiliation, setAffiliation] = useState('student');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    const result = await confirmAffiliation(affiliation);
    // On success the account is confirmed and ProtectedLayout shows the app instead.
    if (!result.ok) {
      setIsSaving(false);
      setError(result.error);
    }
  };

  return (
    <AuthShell
      title={t('chooseAffiliationTitle')}
      subtitle={t('chooseAffiliationSubtitle', { name: user?.name || '' })}
      footer={<button type="button" onClick={signOut} className="link">{t('notYouSignOut')}</button>}
    >
      <form onSubmit={submit} className="space-y-5">
        <FormAlert>{error}</FormAlert>
        <fieldset>
          <legend className="field-label">{t('iAmA')}</legend>
          <div className="mt-1 grid grid-cols-3 gap-2">
            {AFFILIATIONS.map((option) => (
              <label
                key={option}
                className={`cursor-pointer rounded-xl border px-3 py-2 text-center text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500 ${
                  affiliation === option
                    ? 'border-brand-500 bg-brand-500/10 font-medium text-accent'
                    : 'border-border text-muted hover:bg-bg-soft hover:text-ink'
                }`}
              >
                <input
                  type="radio"
                  name="affiliation"
                  value={option}
                  checked={affiliation === option}
                  onChange={() => setAffiliation(option)}
                  className="sr-only"
                />
                {translateOption(option, t)}
              </label>
            ))}
          </div>
          <p className="field-hint">{t('affiliationHint')}</p>
        </fieldset>
        <button type="submit" disabled={isSaving} className="btn btn-primary w-full">
          {isSaving ? t('saving') : t('continue')} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </form>
    </AuthShell>
  );
}
