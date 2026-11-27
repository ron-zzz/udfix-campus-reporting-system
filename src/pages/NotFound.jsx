import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ShieldAlert } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle.jsx';
import LanguageToggle from '../components/LanguageToggle.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { homePathFor } from '../lib/roles';
import useDocumentTitle from '../lib/useDocumentTitle';
import { pageEnter } from '../lib/transitions';

export default function NotFound() {
  const { user } = useAuth();
  const { t } = useLanguage();
  useDocumentTitle(t('pageNotFound'));
  return (
    <motion.div {...pageEnter} className="relative flex min-h-screen flex-col items-center justify-center bg-bg p-6 text-center text-ink">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <LanguageToggle />
        <ThemeToggle />
      </div>
      <span aria-hidden="true" className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-500/15 text-accent">
        <ShieldAlert size={28} />
      </span>
      <h1 className="mb-2 font-display text-6xl font-semibold tracking-tight">404</h1>
      <p className="mb-6 max-w-md text-muted">{t('notFoundBody')}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn btn-primary">{t('backToHome')}</Link>
        {user && <Link to={homePathFor(user.role)} className="btn btn-secondary">{t('goToDashboard')}</Link>}
      </div>
    </motion.div>
  );
}
