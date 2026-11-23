import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import Logo from './Logo.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import LanguageToggle from './LanguageToggle.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import useDocumentTitle from '../lib/useDocumentTitle';
import { fast } from '../lib/transitions';
// Background for every sign-in screen: the creek and arched bridge on campus.
import loginBg from '../assets/login-bg-1024.jpg';

// Shared frame for the sign-in, code and password pages. `documentTitle` names the browser
// tab when the heading doesn't (e.g. "Welcome to UD-Fix" → "Sign in").
// The page sits on a campus photo under a dark tint (in both themes). What's outside the
// card is white on that tint (`surface-dark` gives it white focus rings); the card keeps the
// normal colors.
export default function AuthShell({ title, subtitle, children, footer, documentTitle }) {
  const { t } = useLanguage();
  useDocumentTitle(documentTitle ?? title);
  // The page scrolls inside this box (not the window) with the scrollbar's space always kept
  // (scrollbar-gutter). Switching sign-in method changes the height, and a scrollbar popping in
  // and out would shift everything sideways. The kept space is see-through: the fixed photo
  // shows behind it.
  return (
    <div className="relative isolate flex h-dvh flex-col overflow-y-auto text-ink [scrollbar-gutter:stable]">
      {/* Fixed, so longer pages scroll over a still photo. Slightly blurred (scaled up so the
          blur doesn't leave soft edges), partly desaturated and under a neutral dark tint, so
          the photo stays in the background without making the page look green. */}
      <div aria-hidden="true" className="fixed inset-0 -z-10">
        <img src={loginBg} alt="" decoding="async" className="h-full w-full scale-105 object-cover blur-[3px] saturate-[.55]" />
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/80 via-zinc-950/70 to-zinc-950/85" />
      </div>
      <header className="surface-dark flex items-center justify-between gap-3 p-4">
        <Link to="/" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-white/90 transition hover:bg-white/10 hover:text-white">
          <ArrowLeft size={16} aria-hidden="true" /> {t('backToHome')}
        </Link>
        <div className="flex items-center gap-2">
          <LanguageToggle variant="inverted" />
          <ThemeToggle variant="inverted" />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-12">
        <div className="w-full max-w-md">
          <div className="surface-dark mb-8 flex justify-center text-white">
            <Logo to="/" inverted label={t('logoHome')} />
          </div>
          <div className="card p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)] sm:p-8">
            <h1 className="mb-1 text-2xl font-bold">{title}</h1>
            {/* Keyed by its text, so a new subtitle (e.g. after switching sign-in method) fades in. */}
            {subtitle && (
              <motion.p key={subtitle} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fast} className="mb-6 text-sm text-muted">
                {subtitle}
              </motion.p>
            )}
            {children}
          </div>
          {footer && (
            <div className="surface-dark mt-6 text-center text-sm text-white/85 [&_.link]:text-white">{footer}</div>
          )}
        </div>
      </main>
    </div>
  );
}
