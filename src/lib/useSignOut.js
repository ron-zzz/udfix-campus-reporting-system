import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

// One sign-out behaviour for the sidebar, the account menu and the profile page.
// Admins return to the admin login; everyone else returns to the landing page.
export default function useSignOut() {
  const { user, logout } = useAuth();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  return async () => {
    const wasAdmin = user?.role === 'admin';
    try {
      await logout();
      navigate(wasAdmin ? '/admin/login' : '/', { replace: true });
    } catch (error) {
      addToast(t('signOutFailed', { error: error.message }), 'error');
    }
  };
}
