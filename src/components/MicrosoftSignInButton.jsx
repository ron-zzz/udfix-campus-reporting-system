import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

// Microsoft's four-square logo, which its sign-in branding asks buttons to show.
function MicrosoftLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 21 21" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

// Starts Microsoft sign-in. On success the browser leaves for Microsoft, so the button
// stays busy until then; a failure to start (e.g. Supabase not configured) goes to onError.
// `admin` marks sign-ins from the admin login page (see AuthCallback).
export default function MicrosoftSignInButton({ admin = false, onError }) {
  const { signInWithMicrosoft } = useAuth();
  const { t } = useLanguage();
  const [isRedirecting, setIsRedirecting] = useState(false);

  // Coming back with the browser's Back button can restore this page from the back/forward
  // cache with the button still busy; make it usable again.
  useEffect(() => {
    const handlePageShow = (event) => { if (event.persisted) setIsRedirecting(false); };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const start = async () => {
    onError?.('');
    setIsRedirecting(true);
    const result = await signInWithMicrosoft({ admin });
    if (!result.ok) {
      setIsRedirecting(false);
      onError?.(result.error);
    }
  };

  return (
    <button type="button" onClick={start} disabled={isRedirecting} className="btn btn-secondary w-full">
      <MicrosoftLogo />
      {isRedirecting ? t('redirectingToMicrosoft') : t('continueWithMicrosoft')}
    </button>
  );
}
