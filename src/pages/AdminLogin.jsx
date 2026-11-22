import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import AuthShell from '../components/AuthShell.jsx';
import { FormAlert } from '../components/Field.jsx';
import MicrosoftSignInButton from '../components/MicrosoftSignInButton.jsx';

// Same Microsoft sign-in as everyone else; AuthCallback then refuses accounts that don't
// have the admin role (granted in the SQL Editor).
export default function AdminLogin() {
  const { authError } = useAuth();
  const { t } = useLanguage();
  const [error, setError] = useState('');

  return (
    <AuthShell
      title={t('adminLoginTitle')}
      subtitle={t('adminLoginSubtitle')}
      footer={<>{t('notAnAdmin')} <Link to="/login" className="link">{t('regularLogin')}</Link></>}
    >
      <div className="space-y-4">
        <FormAlert>{error || authError}</FormAlert>
        <MicrosoftSignInButton admin onError={setError} />
      </div>
    </AuthShell>
  );
}
