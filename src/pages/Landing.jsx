import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ShieldCheck, Send, MapPin, CheckCircle2, FilePlus2, ListChecks, Wrench, Sparkles, BarChart3, Bell, EyeOff, Menu, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import LanguageToggle from '../components/LanguageToggle.jsx';
import Logo from '../components/Logo.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import Collapse from '../components/Collapse.jsx';
import useDismiss from '../lib/useDismiss';
import { homePathFor } from '../lib/roles';
import { CATEGORIES, LANGUAGES } from '../lib/mockData';
import { slow } from '../lib/transitions';

const REVEAL = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: slow },
};

const STAGGER = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

const IN_VIEW = { initial: 'hidden', whileInView: 'show', viewport: { once: true, amount: 0.2 }, variants: STAGGER };

// Same order as the sections on the page.
const NAV = [
  { href: '#home', label: 'navHome' },
  { href: '#how', label: 'navHow' },
  { href: '#about', label: 'navAbout' },
  { href: '#features', label: 'navFeatures' },
];

const STEPS = [
  { title: 'stepReportTitle', desc: 'stepReportDesc', icon: FilePlus2 },
  { title: 'stepTrackTitle', desc: 'stepTrackDesc', icon: ListChecks },
  { title: 'stepResolveTitle', desc: 'stepResolveDesc', icon: Wrench },
  { title: 'stepConfirmTitle', desc: 'stepConfirmDesc', icon: CheckCircle2 },
];

const FEATURES = [
  { title: 'featureQuickTitle', desc: 'featureQuickDesc', icon: FilePlus2 },
  { title: 'featureAiTitle', desc: 'featureAiDesc', icon: Sparkles },
  { title: 'featureAnalyticsTitle', desc: 'featureAnalyticsDesc', icon: BarChart3 },
  { title: 'featureNotifyTitle', desc: 'featureNotifyDesc', icon: Bell },
  { title: 'featureAnonTitle', desc: 'featureAnonDesc', icon: EyeOff },
  { title: 'featureTrackTitle', desc: 'featureTrackDesc', icon: ListChecks },
];

const ABOUT_POINTS = ['aboutPoint1', 'aboutPoint2', 'aboutPoint3', 'aboutPoint4'];

export default function Landing() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef(null);
  useDismiss(headerRef, menuOpen, () => setMenuOpen(false));

  const dashboardPath = user ? homePathFor(user.role) : null;
  const reportHref = !user ? '/register' : user.role === 'admin' ? dashboardPath : '/submit-report';

  // Facts about the product itself (not placeholder statistics).
  const facts = [
    { value: String(STEPS.length), label: t('statSteps') },
    { value: String(CATEGORIES.length), label: t('statCategories') },
    { value: String(LANGUAGES.length), label: t('statLanguages') },
    { value: '24/7', label: t('statAvailability') },
  ];

  return (
    <div className="min-h-screen bg-bg text-ink">
      <header ref={headerRef} className="surface-dark sticky top-0 z-30 border-b border-brand-700 bg-brand-800 text-white shadow-soft">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo href="#home" inverted size="sm" subtitle={t('ictBuilding')} label={t('logoHome')} />
          <nav aria-label={t('mainNavigation')} className="hidden items-center gap-6 text-sm text-brand-100 dark:text-brand-400 md:flex">
            {NAV.map((item) => (
              <a key={item.href} href={item.href} className="rounded transition hover:text-white">{t(item.label)}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <LanguageToggle variant="inverted" />
            <ThemeToggle variant="inverted" />
            {user ? (
              <Link to={dashboardPath} className="btn hidden bg-white text-brand-800 hover:bg-white/90 sm:inline-flex">
                {t('dashboard')}
              </Link>
            ) : (
              <>
                <Link to="/login" className="hidden rounded-xl px-3 py-2 text-sm text-brand-100 transition hover:text-white dark:text-brand-400 sm:block">
                  {t('login')}
                </Link>
                <Link to="/register" className="btn hidden bg-white text-brand-800 hover:bg-white/90 sm:inline-flex">
                  {t('register')}
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              aria-expanded={menuOpen}
              aria-controls="landing-menu"
              aria-label={menuOpen ? t('closeMenu') : t('openMenu')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/25 bg-white/10 transition hover:bg-white/20 md:hidden"
            >
              {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
        <Collapse open={menuOpen} id="landing-menu" className="border-t border-brand-700 px-4 pb-4 pt-2 md:hidden">
          <nav aria-label={t('mainNavigation')} className="flex flex-col">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-brand-100 transition hover:bg-brand-700 hover:text-white dark:text-brand-400"
              >
                {t(item.label)}
              </a>
            ))}
          </nav>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-brand-700 pt-3">
            {user ? (
              <Link to={dashboardPath} className="btn col-span-2 bg-white text-brand-800 hover:bg-white/90">{t('dashboard')}</Link>
            ) : (
              <>
                <Link to="/login" className="btn border border-white/25 text-white hover:bg-white/10">{t('login')}</Link>
                <Link to="/register" className="btn bg-white text-brand-800 hover:bg-white/90">{t('register')}</Link>
              </>
            )}
          </div>
        </Collapse>
      </header>

      <main>
        <section id="home" className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-2">
          <motion.div initial="hidden" animate="show" variants={STAGGER}>
            <motion.span variants={REVEAL} className="mb-4 inline-block rounded-full bg-brand-500/15 px-3 py-1 text-xs font-medium text-accent">
              {t('heroBadge')}
            </motion.span>
            <motion.h1 variants={REVEAL} className="text-4xl font-extrabold leading-tight sm:text-5xl">
              {t('heroTitleLead')} <span className="text-accent">{t('heroTitleAccent')}</span>
            </motion.h1>
            <motion.p variants={REVEAL} className="mt-5 max-w-lg text-lg text-muted">{t('heroBody')}</motion.p>
            <motion.div variants={REVEAL} className="mt-7 flex flex-wrap gap-3">
              <Link to={reportHref} className="btn btn-primary px-5 py-3 text-base">
                {t('reportConcern')} <Send size={16} aria-hidden="true" />
              </Link>
              <a href="#how" className="btn btn-secondary px-5 py-3 text-base">{t('learnMore')}</a>
            </motion.div>
            <motion.ul variants={REVEAL} className="mt-6 flex flex-wrap gap-6 text-sm text-muted">
              <li className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-accent" aria-hidden="true" /> {t('heroPointAnonymous')}</li>
              <li className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-accent" aria-hidden="true" /> {t('heroPointAI')}</li>
            </motion.ul>
          </motion.div>

          <motion.div
            role="img"
            aria-label={t('mockAlt')}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...slow, delay: 0.2 }}
            className="relative rounded-2xl border-2 border-brand-300 border-t-4 border-t-brand-600 bg-bg-card p-5 shadow-glow sm:p-6"
          >
            <div className="-mx-5 -mt-5 mb-5 flex items-center justify-between rounded-t-xl border-b border-brand-100 bg-brand-50 px-5 py-4 sm:-mx-6 sm:-mt-6 sm:px-6">
              <span className="flex items-center gap-2 font-semibold text-ink"><ShieldCheck size={18} className="text-accent" /> {t('mockRecentReport')}</span>
              <SeverityBadge severity="Severe" />
            </div>
            <div className="mb-4 flex h-28 items-center justify-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 text-center text-sm text-ink">
              <MapPin size={14} /> {t('mockReportTitle')}
            </div>
            <div className="rounded-xl border border-brand-200 bg-brand-50 p-4">
              <div className="mb-3 text-sm font-semibold text-accent">{t('aiSuggestionTitle')}</div>
              <div className="grid grid-cols-3 gap-2 text-sm">
                <div><div className="text-xs text-muted">{t('category')}</div><div>{translateOption('Safety Concern', t)}</div></div>
                <div><div className="mb-1 text-xs text-muted">{t('severity')}</div><SeverityBadge severity="Severe" /></div>
                <div><div className="text-xs text-muted">{t('confidence')}</div><div className="font-semibold text-accent">{t('confidenceHigh')}</div></div>
              </div>
            </div>
          </motion.div>
        </section>

        <section id="how" className="border-y border-border bg-bg-soft/60 py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 text-center sm:px-6">
            <span className="text-xs font-semibold uppercase tracking-wide text-accent">{t('navHow')}</span>
            <h2 className="mt-2 text-3xl font-bold">{t('howTitle')}</h2>
            <p className="mx-auto mt-3 max-w-2xl text-muted">{t('howBody')}</p>
            <motion.ol {...IN_VIEW} className="mt-9 grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(({ title, desc, icon: Icon }, index) => (
                <motion.li key={title} variants={REVEAL} className="card min-h-52 p-5">
                  <div className="mb-5 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-muted">{t('stepLabel', { number: index + 1 })}</span>
                    <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700 dark:text-brand-400">
                      <Icon size={19} />
                    </span>
                  </div>
                  <h3 className="mb-2 text-lg font-semibold">{t(title)}</h3>
                  <p className="text-sm leading-relaxed text-muted">{t(desc)}</p>
                </motion.li>
              ))}
            </motion.ol>
          </div>
        </section>

        <section id="about" className="py-16">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wide text-accent">{t('aboutEyebrow')}</span>
              <h2 className="mt-2 text-3xl font-bold">{t('aboutTitle')}</h2>
              <p className="mt-4 text-muted">{t('aboutBody')}</p>
              <ul className="mt-5 space-y-2 text-sm">
                {ABOUT_POINTS.map((key) => (
                  <li key={key} className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="shrink-0 text-accent" aria-hidden="true" /> {t(key)}
                  </li>
                ))}
              </ul>
            </div>
            <motion.dl {...IN_VIEW} className="grid grid-cols-2 gap-4">
              {facts.map((fact) => (
                <motion.div key={fact.label} variants={REVEAL} className="card flex flex-col-reverse p-5">
                  <dt className="mt-1 text-sm text-muted">{fact.label}</dt>
                  <dd className="text-3xl font-bold text-accent">{fact.value}</dd>
                </motion.div>
              ))}
            </motion.dl>
          </div>
        </section>

        <section id="features" className="border-y border-border bg-bg-soft/60 py-16">
          <div className="mx-auto max-w-7xl px-4 text-center sm:px-6">
            <span className="text-xs font-semibold uppercase tracking-wide text-accent">{t('featuresEyebrow')}</span>
            <h2 className="mt-2 text-3xl font-bold">{t('featuresTitle')}</h2>
            <p className="mx-auto mt-3 max-w-2xl text-muted">{t('featuresBody')}</p>
            <motion.ul {...IN_VIEW} className="mt-9 grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ title, desc, icon: Icon }) => (
                <motion.li key={title} variants={REVEAL} className="flex min-h-36 items-start gap-4 rounded-xl border border-brand-100 border-l-4 border-l-brand-500 bg-bg-card p-5 shadow-soft">
                  <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700 dark:text-brand-400">
                    <Icon size={20} strokeWidth={1.8} />
                  </span>
                  <div>
                    <h3 className="mb-2 font-semibold text-ink">{t(title)}</h3>
                    <p className="text-sm leading-relaxed text-muted">{t(desc)}</p>
                  </div>
                </motion.li>
              ))}
            </motion.ul>
          </div>
        </section>

        <section className="py-14 text-center">
          <div className="mx-auto max-w-2xl px-4">
            <h2 className="mb-2 text-2xl font-bold">{t('ctaTitle')}</h2>
            <p className="mb-6 text-muted">{t('ctaBody')}</p>
            <Link to={reportHref} className="btn btn-primary px-6 py-3 text-base">
              {t('reportConcern')} <Send size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="surface-dark border-t border-brand-700 bg-brand-800 py-10 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-3">
          <div>
            <Logo inverted size="sm" subtitle={t('ictBuilding')} />
            <p className="mt-3 max-w-xs text-sm text-brand-100 dark:text-brand-400">{t('footerTagline')}</p>
          </div>
          <nav aria-label={t('footerNavigation')}>
            <h2 className="text-sm font-semibold">{t('explore')}</h2>
            <ul className="mt-3 space-y-2 text-sm text-brand-100 dark:text-brand-400">
              <li><a href="#how" className="rounded hover:text-white hover:underline">{t('navHow')}</a></li>
              <li><a href="#features" className="rounded hover:text-white hover:underline">{t('navFeatures')}</a></li>
              <li><Link to="/login" className="rounded hover:text-white hover:underline">{t('login')}</Link></li>
              <li><Link to="/admin/login" className="rounded hover:text-white hover:underline">{t('adminLoginLink')}</Link></li>
            </ul>
          </nav>
          <div>
            <h2 className="text-sm font-semibold">{t('emergencyTitle')}</h2>
            <p className="mt-3 text-sm text-brand-100 dark:text-brand-400">{t('emergencyAnswer')}</p>
          </div>
        </div>
        <p className="mx-auto mt-8 max-w-7xl border-t border-brand-700 px-4 pt-6 text-sm text-brand-100 dark:text-brand-400 sm:px-6">
          © {new Date().getFullYear()} UD-Fix. {t('footerBuiltFor')}
        </p>
      </footer>
    </div>
  );
}
