import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Send, MapPin, Check, CheckCircle2, FilePlus2, ListChecks, Wrench, Sparkles, BarChart3, Bell, EyeOff, Menu, X, ArrowRight, ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import LanguageToggle from '../components/LanguageToggle.jsx';
import Logo from '../components/Logo.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import ProgressSteps from '../components/ProgressSteps.jsx';
import Collapse from '../components/Collapse.jsx';
// Hero background: the De La Salle statue on campus (960 px for phones, 1920 px for laptops).
import heroSmall from '../assets/campus-hero-960.jpg';
import heroLarge from '../assets/campus-hero-1920.jpg';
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

const HERO_POINTS = ['heroPointAnonymous', 'heroPointAI', 'heroPointUpdates'];

export default function Landing() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef(null);
  useDismiss(headerRef, menuOpen, () => setMenuOpen(false));

  const dashboardPath = user ? homePathFor(user.role) : null;
  const reportHref = !user ? '/login' : user.role === 'admin' ? dashboardPath : '/submit-report';

  // Facts about the product itself (not placeholder statistics).
  const facts = [
    { value: String(STEPS.length), label: t('statSteps') },
    { value: String(CATEGORIES.length), label: t('statCategories') },
    { value: String(LANGUAGES.length), label: t('statLanguages') },
    { value: '24/7', label: t('statAvailability') },
  ];

  return (
    <div className="min-h-screen bg-bg text-ink">
      {/* Green glass: see-through dark green, so the campus photo shows under it at the top. */}
      <header
        ref={headerRef}
        className={`surface-dark sticky top-0 z-30 border-b border-white/10 text-white backdrop-blur-md transition-colors ${menuOpen ? 'bg-brand-800/95' : 'bg-brand-800/80'}`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo href="#home" inverted size="sm" label={t('logoHome')} />
          <nav aria-label={t('mainNavigation')} className="hidden items-center gap-6 text-sm font-medium text-white/90 md:flex">
            {NAV.map((item) => (
              <a key={item.href} href={item.href} className="rounded transition hover:text-white">{t(item.label)}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <LanguageToggle variant="inverted" />
            <ThemeToggle variant="inverted" />
            {/* There's no registration (admins add accounts), so sign-in is the only button. */}
            <Link to={user ? dashboardPath : '/login'} className="btn hidden bg-white text-brand-800 hover:bg-white/90 sm:inline-flex">
              {user ? t('dashboard') : t('signIn')} <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              aria-expanded={menuOpen}
              aria-controls="landing-menu"
              aria-label={menuOpen ? t('closeMenu') : t('openMenu')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white transition hover:bg-white/20 md:hidden"
            >
              {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
        <Collapse open={menuOpen} id="landing-menu" className="border-t border-white/15 px-4 pb-4 pt-2 md:hidden">
          <nav aria-label={t('mainNavigation')} className="flex flex-col">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-white/90 transition hover:bg-white/10 hover:text-white"
              >
                {t(item.label)}
              </a>
            ))}
          </nav>
          <div className="mt-3 border-t border-white/15 pt-3">
            <Link to={user ? dashboardPath : '/login'} className="btn w-full bg-white text-brand-800 hover:bg-white/90">
              {user ? t('dashboard') : t('signIn')}
            </Link>
          </div>
        </Collapse>
      </header>

      <main>
        {/* Pulled up under the sticky header (-mt-16 pt-16) so the photo runs behind it. */}
        <section id="home" className="relative isolate -mt-16 overflow-hidden pt-16">
          {/* The campus photo, faded into the page color: from the top on phones, from the left
              (behind the text) on laptops. The fades use the page color, so dark mode darkens it. */}
          <div aria-hidden="true" className="absolute inset-0 -z-10">
            <img
              src={heroLarge}
              srcSet={`${heroSmall} 960w, ${heroLarge} 1920w`}
              sizes="100vw"
              alt=""
              fetchpriority="high"
              decoding="async"
              className="h-full w-full object-cover saturate-[.9]"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-bg/80 via-bg/70 to-bg lg:bg-gradient-to-r lg:from-bg/90 lg:from-25% lg:via-bg/60 lg:via-50% lg:to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-bg to-transparent" />
          </div>

          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-24 pt-14 sm:px-6 lg:min-h-[40rem] lg:grid-cols-2 lg:pt-16">
            <motion.div initial="hidden" animate="show" variants={STAGGER}>
              <motion.span
                variants={REVEAL}
                className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-bg-card/90 px-3 py-1 text-xs font-medium text-ink shadow-soft"
              >
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                {t('heroBadge')}
              </motion.span>
              <motion.h1 variants={REVEAL} className="font-display text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                {t('heroTitleLead')} <em className="font-medium text-accent">{t('heroTitleAccent')}</em>
              </motion.h1>
              {/* Full ink rather than the muted gray: this text sits over the photo. */}
              <motion.p variants={REVEAL} className="mt-6 max-w-lg text-lg leading-relaxed text-ink">{t('heroBody')}</motion.p>
              <motion.div variants={REVEAL} className="mt-8 flex flex-wrap gap-3">
                <Link to={reportHref} className="btn btn-primary px-5 py-3 text-base">
                  <Send size={16} aria-hidden="true" /> {t('reportConcern')}
                </Link>
                <a href="#how" className="btn btn-secondary px-5 py-3 text-base">
                  {t('learnMore')} <ArrowRight size={16} aria-hidden="true" />
                </a>
              </motion.div>
              <motion.ul variants={REVEAL} className="mt-7 flex max-w-lg flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-ink">
                {HERO_POINTS.map((key) => (
                  <li key={key} className="flex items-center gap-1.5">
                    <Check size={15} className="shrink-0 text-accent" aria-hidden="true" /> {t(key)}
                  </li>
                ))}
              </motion.ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...slow, delay: 0.2 }}
              className="mx-auto w-full max-w-md lg:mr-0"
            >
              <p className="mb-3 text-center">
                <span className="inline-block rounded-full bg-bg/75 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/80 backdrop-blur-sm">
                  {t('mockPeek')}
                </span>
              </p>
              <div
                role="img"
                aria-label={t('mockAlt')}
                className="rounded-3xl border border-border bg-bg-card p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.35)] sm:p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="muted-label font-semibold">{t('mockRecentReport')}</span>
                  <SeverityBadge severity="Severe" />
                </div>
                <div className="mt-4 flex items-start gap-3">
                  <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/15 text-accent">
                    <MapPin size={18} />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-lg font-semibold leading-snug text-ink">{t('mockReportTitle')}</p>
                    <p className="mt-0.5 text-sm text-muted">{t('mockReportPlace')}</p>
                  </div>
                </div>
                <div className="mt-5 rounded-2xl border border-border bg-bg-soft/70 p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                    <Sparkles size={13} aria-hidden="true" /> {t('aiSuggestionTitle')}
                  </p>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">{t('category')}</dt>
                      <dd className="font-medium text-ink">{translateOption('Safety Concern', t)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">{t('severity')}</dt>
                      <dd><SeverityBadge severity="Severe" /></dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">{t('confidence')}</dt>
                      <dd className="font-semibold text-accent">{t('confidenceHigh')}</dd>
                    </div>
                  </dl>
                </div>
                <ProgressSteps status="In Progress" className="mt-5" />
                <p className="mt-4 rounded-xl bg-bg-soft px-3 py-2.5 text-xs leading-relaxed text-muted">{t('mockNote')}</p>
              </div>
            </motion.div>
          </div>
        </section>

        <section id="how" className="border-y border-border bg-bg-soft/60 py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 text-center sm:px-6">
            <span className="text-xs font-semibold uppercase tracking-wide text-accent">{t('navHow')}</span>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight">{t('howTitle')}</h2>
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
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight">{t('aboutTitle')}</h2>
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
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight">{t('featuresTitle')}</h2>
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
            <h2 className="mb-2 font-display text-3xl font-semibold tracking-tight">{t('ctaTitle')}</h2>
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
            <Logo inverted size="sm" />
            <p className="mt-3 max-w-xs text-sm text-brand-100 dark:text-brand-400">{t('footerTagline')}</p>
          </div>
          <nav aria-label={t('footerNavigation')}>
            <h2 className="text-sm font-semibold">{t('explore')}</h2>
            <ul className="mt-3 space-y-2 text-sm text-brand-100 dark:text-brand-400">
              <li><a href="#how" className="rounded hover:text-white hover:underline">{t('navHow')}</a></li>
              <li><a href="#features" className="rounded hover:text-white hover:underline">{t('navFeatures')}</a></li>
              <li><Link to="/login" className="rounded hover:text-white hover:underline">{t('login')}</Link></li>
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
