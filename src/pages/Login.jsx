import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import AuthShell from '../components/AuthShell.jsx';
import { FormAlert } from '../components/Field.jsx';
import MicrosoftSignInButton from '../components/MicrosoftSignInButton.jsx';

// Microsoft (DLSU-D accounts) is the only way in, and there's no registration: admins add
// accounts in Supabase. The rest happens in AuthCallback.
export default function Login() {
  const { authError } = useAuth();
  const { t } = useLanguage();
  const [error, setError] = useState('');

  return (
    <AuthShell title={t('loginTitle')} subtitle={t('loginSubtitle')}>
      <div className="space-y-4">
        <FormAlert>{error || authError}</FormAlert>
        <MicrosoftSignInButton onError={setError} />
        <p className="text-center text-sm text-muted">{t('dlsudAccountNote')}</p>
      </div>

      <p className="mt-6 border-t border-border pt-5 text-center text-sm text-muted">
        {t('adminQuestion')} <Link to="/admin/login" className="link">{t('adminLoginLink')}</Link>
      </p>
    </AuthShell>
  );
}
