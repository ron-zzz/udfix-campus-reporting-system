import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Send, Check, CheckCircle2, FilePlus2, ListChecks, Wrench, Sparkles, BarChart3, Bell, EyeOff, Menu, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage, translateOption, categoryHint } from '../context/LanguageContext.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import LanguageToggle from '../components/LanguageToggle.jsx';
import Logo from '../components/Logo.jsx';
import TrackerDemo from '../components/TrackerDemo.jsx';
import Collapse from '../components/Collapse.jsx';
// Hero background: the De La Salle statue on campus (960 px for phones, 1920 px for laptops).
import heroSmall from '../assets/campus-hero-960.jpg';
import heroLarge from '../assets/campus-hero-1920.jpg';
import useDismiss from '../lib/useDismiss';
import { homePathFor } from '../lib/roles';
import { CATEGORIES } from '../lib/mockData';
import { categoryIcon } from '../lib/categoryIcons';
import { spring, slow } from '../lib/transitions';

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

// The route draws in: each stop pops in, then its line runs on to the next stop.
const STEP_GAP = 0.45; // seconds from one stop to the next
const stopIn = {
  hidden: { opacity: 0, scale: 0.5 },
  show: (i) => ({ opacity: 1, scale: 1, transition: { ...spring, delay: i * STEP_GAP } }),
};
const textIn = {
  hidden: { opacity: 0, y: 8 },
  show: (i) => ({ opacity: 1, y: 0, transition: { ...slow, delay: i * STEP_GAP + 0.1 } }),
};
// Clipping from the right and the bottom at once reveals the line across on laptops and down on phones.
const lineIn = {
  hidden: { clipPath: 'inset(0 100% 100% 0)' },
  show: (i) => ({ clipPath: 'inset(0 0% 0% 0)', transition: { duration: STEP_GAP - 0.15, ease: 'easeInOut', delay: i * STEP_GAP + 0.15 } }),
};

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

const SECTION_TITLE = 'font-display text-3xl font-semibold tracking-tight sm:text-4xl';

// Width of a category hint bubble (w-64), to decide which way it opens.
const HINT_WIDTH_PX = 256;

export default function Landing() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef(null);
  useDismiss(headerRef, menuOpen, () => setMenuOpen(false));
  // The category chip whose hint is showing: on mouse hover, or on focus (keyboard, or a tap on
  // phones, which have no hover). Opens toward the side with room, so it never runs off screen.
  const [hint, setHint] = useState(null);
  const showHint = (category, element) => {
    const { left } = element.getBoundingClientRect();
    setHint({ category, alignRight: left + HINT_WIDTH_PX > window.innerWidth - 16 });
  };
  const hideHint = () => setHint(null);

  const dashboardPath = user ? homePathFor(user.role) : null;
  const reportHref = !user ? '/login' : user.role === 'admin' ? dashboardPath : '/submit-report';

  return (
    <motion.div className="min-h-screen bg-bg text-ink">
      {/* Green glass: see-through dark green, so the campus photo shows under it at the top. */}
      <header
        ref={headerRef}
        className={`surface-dark sticky top-0 z-30 border-b border-white/10 text-white backdrop-blur-md transition-colors ${menuOpen ? 'bg-brand-800/95' : 'bg-brand-800/80'}`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo href="#home" size="sm" label={t('logoHome')} />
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
              {user ? t('dashboard') : t('signIn')}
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

          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-20 pt-12 sm:px-6 lg:min-h-[40rem] lg:grid-cols-2 lg:pt-10">
            <div>
              <h1 className="font-display text-[2.75rem] font-semibold leading-[0.98] tracking-tight sm:text-6xl lg:text-[4.25rem]">
                {t('heroTitleLead')} {t('heroTitleAccent')}
              </h1>
              {/* Full ink rather than the muted gray: this text sits over the photo. */}
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink">{t('heroBody')}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to={reportHref} className="btn btn-primary px-5 py-3 text-base">
                  <Send size={16} aria-hidden="true" /> {t('reportConcern')}
                </Link>
                <a href="#how" className="btn btn-secondary px-5 py-3 text-base">{t('learnMore')}</a>
              </div>
              <ul className="mt-7 flex max-w-lg flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-ink">
                {HERO_POINTS.map((key) => (
                  <li key={key} className="flex items-center gap-1.5">
                    <Check size={15} className="shrink-0 text-accent" aria-hidden="true" /> {t(key)}
                  </li>
                ))}
              </ul>
            </div>

            <TrackerDemo />
          </div>
        </section>

        <section id="how" className="border-y border-border bg-bg-card py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className={SECTION_TITLE}>{t('howTitle')}</h2>
            <p className="mt-3 max-w-2xl text-muted">{t('howBody')}</p>
            {/* The steps as stops on one route: a line runs down through them on phones and
                across them on laptops. Numbered, because the order is the point. The route
                draws in once, the first time it scrolls into view. */}
            <motion.ol
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.3 }}
              className="mt-10 grid gap-8 lg:grid-cols-4 lg:gap-6"
            >
              {STEPS.map(({ title, desc, icon: Icon }, index) => (
                <li key={title} className="relative pl-14 lg:pl-0 lg:pt-14">
                  {index < STEPS.length - 1 && (
                    <motion.span
                      variants={lineIn}
                      custom={index}
                      aria-hidden="true"
                      className="absolute -bottom-8 left-5 top-10 w-0.5 bg-brand-500/40 lg:-right-6 lg:bottom-auto lg:left-10 lg:top-5 lg:h-0.5 lg:w-auto"
                    />
                  )}
                  <motion.span
                    variants={stopIn}
                    custom={index}
                    aria-hidden="true"
                    className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 font-display text-lg font-semibold text-white"
                  >
                    {index + 1}
                  </motion.span>
                  <motion.div variants={textIn} custom={index}>
                    <h3 className="flex items-center gap-2 text-lg font-semibold">
                      <Icon size={18} aria-hidden="true" className="shrink-0 text-accent" /> {t(title)}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{t(desc)}</p>
                  </motion.div>
                </li>
              ))}
            </motion.ol>
          </div>
        </section>

        <section id="about" className="py-16">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2">
            <div>
              <h2 className={SECTION_TITLE}>{t('aboutTitle')}</h2>
              <p className="mt-4 max-w-xl text-muted">{t('aboutBody')}</p>
              <ul className="mt-5 space-y-2 text-sm">
                {ABOUT_POINTS.map((key) => (
                  <li key={key} className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="shrink-0 text-accent" aria-hidden="true" /> {t(key)}
                  </li>
                ))}
              </ul>
            </div>
            {/* What people can report, as the tags they'd pick from. */}
            <div className="lg:pt-2">
              <h3 className="font-semibold text-ink">{t('statCategories')}</h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {CATEGORIES.map((category, index) => {
                  const Icon = categoryIcon(category);
                  const open = hint?.category === category;
                  return (
                    <li
                      key={category}
                      tabIndex={0}
                      aria-describedby={`category-hint-${index}`}
                      onPointerEnter={(event) => event.pointerType === 'mouse' && showHint(category, event.currentTarget)}
                      onPointerLeave={(event) => event.pointerType === 'mouse' && hideHint()}
                      onFocus={(event) => showHint(category, event.currentTarget)}
                      onBlur={hideHint}
                      onKeyDown={(event) => event.key === 'Escape' && hideHint()}
                      className="relative inline-flex cursor-help items-center gap-2 rounded-md border border-control/50 bg-bg-card px-3 py-1.5 text-sm text-ink transition-colors hover:border-brand-500/60"
                    >
                      <Icon size={15} aria-hidden="true" className="shrink-0 text-accent" /> {translateOption(category, t)}
                      {/* Always in the page, so screen readers hear it on focus; drawn as a bubble only while open. */}
                      <span
                        id={`category-hint-${index}`}
                        role="tooltip"
                        className={open
                          ? `absolute bottom-full z-10 mb-2 w-64 max-w-[calc(100vw-2rem)] rounded-lg bg-ink px-3 py-2 text-xs leading-snug text-bg shadow-soft ${hint.alignRight ? 'right-0' : 'left-0'}`
                          : 'sr-only'}
                      >
                        {categoryHint(category, t)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>

        <section id="features" className="border-y border-border bg-bg-card py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className={SECTION_TITLE}>{t('featuresTitle')}</h2>
            <p className="mt-3 max-w-2xl text-muted">{t('featuresBody')}</p>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ title, desc, icon: Icon }) => (
                <li key={title}>
                  <Icon size={22} strokeWidth={1.8} aria-hidden="true" className="text-accent" />
                  <h3 className="mt-3 font-semibold text-ink">{t(title)}</h3>
                  <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{t(desc)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6 px-4 sm:px-6">
            <div>
              <h2 className={SECTION_TITLE}>{t('ctaTitle')}</h2>
              <p className="mt-2 text-muted">{t('ctaBody')}</p>
            </div>
            <Link to={reportHref} className="btn btn-primary px-6 py-3 text-base">
              <Send size={16} aria-hidden="true" /> {t('reportConcern')}
            </Link>
          </div>
        </section>
      </main>

      <footer className="surface-dark border-t border-brand-700 bg-brand-800 py-10 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-3">
          <div>
            <Logo size="sm" />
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
    </motion.div>
  );
}
