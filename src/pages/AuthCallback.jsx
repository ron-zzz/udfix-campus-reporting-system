import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { clearSignInIntent, isAdminSignIn, useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import AuthShell from '../components/AuthShell.jsx';
import { FormAlert } from '../components/Field.jsx';
import { PageLoader } from '../components/Spinner.jsx';
import { homePathFor } from '../lib/roles';

// Supabase reports a failed Microsoft sign-in (e.g. the user cancelled) as error_code and
// error_description in the query string or the URL fragment. supabase-js leaves them there.
function readRedirectError() {
  for (const part of [window.location.search, window.location.hash.replace(/^#/, '')]) {
    const params = new URLSearchParams(part);
    const description = params.get('error_description') || params.get('error');
    if (description) return { code: params.get('error_code') || '', description };
  }
  return null;
}

// Sign-ups are off, so a DLSU-D Microsoft account that no admin has added yet is refused
// with "Signups not allowed for this instance".
const isMissingAccount = (error) => error.code === 'signup_disabled' || /signups? not allowed/i.test(error.description);

// Where Microsoft sign-in lands (the redirectTo in AuthContext). supabase-js restores the
// session from the URL by itself; this page waits for the profile, then sends the user to
// their home page, or explains what went wrong.
export default function AuthCallback() {
  const { user, isLoading, authError, logout } = useAuth();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [redirectError] = useState(readRedirectError);
  const [wantsAdmin] = useState(isAdminSignIn);
  const [deniedAdmin, setDeniedAdmin] = useState(false);
  const handled = useRef(false);

  useEffect(() => { clearSignInIntent(); }, []);

  useEffect(() => {
    if (isLoading || redirectError || !user || handled.current) return;
    handled.current = true;

    // Started on the admin login page with an account that isn't an admin.
    if (wantsAdmin && user.role !== 'admin') {
      setDeniedAdmin(true);
      logout().catch((error) => console.error('Unable to sign out a non-admin account:', error));
      return;
    }

    addToast(t(user.role === 'admin' ? 'adminWelcomeToast' : 'welcomeToast'), 'success');
    navigate(homePathFor(user.role), { replace: true });
  }, [isLoading, redirectError, user, wantsAdmin, logout, addToast, t, navigate]);

  let message = '';
  if (redirectError) {
    message = isMissingAccount(redirectError)
      ? t('accountNotFound')
      : t('microsoftSignInFailed', { error: redirectError.description });
  }
  else if (deniedAdmin) message = t('noAdminAccess');
  else if (authError) message = authError;
  else if (!isLoading && !user) message = t('signInIncomplete');

  if (!message) return <PageLoader fullScreen label={t('finishingSignIn')} />;

  return (
    <AuthShell title={t('signInProblemTitle')}>
      <FormAlert>{message}</FormAlert>
      <Link to={wantsAdmin ? '/admin/login' : '/login'} className="btn btn-primary mt-4 w-full">
        {t('backToSignIn')}
      </Link>
    </AuthShell>
  );
}
