import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import Logo from './Logo.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import LanguageToggle from './LanguageToggle.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import useDocumentTitle from '../lib/useDocumentTitle';
import CrossFade from './CrossFade.jsx';
// Background for every sign-in screen: the statue in the campus plaza (same photo as the
// landing page hero, so the browser usually has it cached already).
import campusSmall from '../assets/campus-hero-960.jpg';
import campusLarge from '../assets/campus-hero-1920.jpg';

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
      {/* Fixed, so longer pages scroll over a still photo. The photo stays sharp and in full
          color under a dark green-black tint, with darker edges (a vignette) that pull the eye
          to the card in the middle. */}
      <div aria-hidden="true" className="fixed inset-0 -z-10 bg-[#0b1510]">
        <img
          src={campusLarge}
          srcSet={`${campusSmall} 960w, ${campusLarge} 1920w`}
          sizes="100vw"
          alt=""
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#0b1510]/70" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(5,10,8,0.6)_100%)]" />
      </div>
      <header className="surface-dark flex items-center justify-between gap-3 p-4">
        <Link to="/" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-white/90 transition hover:bg-white/10 hover:text-white">
          {t('backToHome')}
        </Link>
        <div className="flex items-center gap-2">
          <LanguageToggle variant="inverted" />
          <ThemeToggle variant="inverted" />
        </div>
      </header>
      {/* Top-anchored, not centred: when the card grows (switching sign-in method) only its
          bottom edge moves, so the tabs stay under the pointer. */}
      <main className="flex flex-1 items-start justify-center px-4 pb-12 pt-[4vh] sm:pt-[8vh]">
        <motion.div className="w-full max-w-md">
          <div className="surface-dark mb-8 flex justify-center text-white">
            <Logo to="/" label={t('logoHome')} />
          </div>
          {/* The card is cut like a repair tag: a punched hole at the top shows the dark photo. */}
          <div className="card relative p-6 pt-12 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)] sm:p-8 sm:pt-14">
            <span aria-hidden="true" className="absolute left-1/2 top-4 h-4 w-4 -translate-x-1/2 rounded-full border border-control bg-[#0b1510] shadow-inner sm:top-5" />
            <h1 className="mb-1 font-display text-3xl font-semibold tracking-tight">{title}</h1>
            {/* A new subtitle (e.g. after switching sign-in method) crossfades with the old one. */}
            {subtitle && (
              <p className="mb-6 text-sm text-muted">
                <CrossFade id={subtitle}>{subtitle}</CrossFade>
              </p>
            )}
            {children}
          </div>
          {footer && (
            <div className="surface-dark mt-6 text-center text-sm text-white/85 [&_.link]:text-white">{footer}</div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
