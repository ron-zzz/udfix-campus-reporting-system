import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Logo from './Logo.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import LanguageToggle from './LanguageToggle.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import useDocumentTitle from '../lib/useDocumentTitle';

// Shared frame for the sign-in, code and password pages. `documentTitle` names the browser
// tab when the heading doesn't (e.g. "Welcome to UD-Fix" → "Sign in").
export default function AuthShell({ title, subtitle, children, footer, documentTitle }) {
  const { t } = useLanguage();
  useDocumentTitle(documentTitle ?? title);
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <header className="flex items-center justify-between gap-3 p-4">
        <Link to="/" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-muted transition hover:bg-bg-soft hover:text-ink">
          <ArrowLeft size={16} aria-hidden="true" /> {t('backToHome')}
        </Link>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center">
            <Logo to="/" label={t('logoHome')} />
          </div>
          <div className="card p-6 shadow-soft sm:p-8">
            <h1 className="mb-1 text-2xl font-bold">{title}</h1>
            {subtitle && <p className="mb-6 text-sm text-muted">{subtitle}</p>}
            {children}
          </div>
          {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
