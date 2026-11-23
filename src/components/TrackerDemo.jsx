import React, { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { CheckCircle2, MapPin, Search, Sparkles, Wrench } from 'lucide-react';
import SeverityBadge from './SeverityBadge.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import { STATUSES, STATUS_COLOR } from '../lib/mockData';
import { base, fast } from '../lib/transitions';

// What the reporter sees at each stage (same order as STATUSES).
const STAGES = [
  { icon: Search, note: 'mockNoteReview' },
  { icon: Wrench, note: 'mockNote' },
  { icon: CheckCircle2, note: 'mockNoteResolved' },
];

const TILT_DEGREES = 6;
const TILT_SPRING = { stiffness: 200, damping: 20 };

// The landing page's example report. Visitors click the progress steps to see what the
// reporter sees at each stage; with a mouse, the card tilts gently toward the pointer.
export default function TrackerDemo() {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const [stage, setStage] = useState(1);
  const { icon: StageIcon, note } = STAGES[stage];
  const stageColor = STATUS_COLOR[STATUSES[stage]];

  // Pointer position over the card, from -0.5 (left / top) to 0.5 (right / bottom).
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [TILT_DEGREES, -TILT_DEGREES]), TILT_SPRING);
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-TILT_DEGREES, TILT_DEGREES]), TILT_SPRING);
  // Measured once when the pointer comes in (the card's box changes as it tilts).
  const bounds = useRef(null);

  const tiltEnabled = (event) => !reduceMotion && event.pointerType === 'mouse';
  const startTilt = (event) => {
    if (tiltEnabled(event)) bounds.current = event.currentTarget.getBoundingClientRect();
  };
  const tilt = (event) => {
    const rect = bounds.current;
    if (!rect || !tiltEnabled(event)) return;
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
  };
  const endTilt = () => {
    bounds.current = null;
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <div style={{ perspective: 1000 }}>
      <motion.figure
        style={{ rotateX, rotateY }}
        whileHover={reduceMotion ? undefined : { y: -4 }}
        onPointerEnter={startTilt}
        onPointerMove={tilt}
        onPointerLeave={endTilt}
        className="rounded-3xl border border-border bg-bg-card p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.35)] transition-shadow duration-300 hover:shadow-[0_36px_70px_-24px_rgba(0,0,0,0.45)] sm:p-6"
      >
        <figcaption className="sr-only">{t('mockAlt')}</figcaption>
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

        {/* Clickable progress steps: the bars fill left to right up to the chosen stage. */}
        <div role="group" aria-label={t('mockTryHint')} className="mt-4 grid grid-cols-3 gap-1.5">
          {STATUSES.map((status, index) => {
            const filled = index <= stage;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={stage === index}
                onClick={() => setStage(index)}
                className="group rounded-md py-2 text-left"
              >
                <span className="block h-1.5 overflow-hidden rounded-full bg-border">
                  <motion.span
                    className="block h-full origin-left rounded-full bg-brand-600"
                    initial={false}
                    animate={{ scaleX: filled ? 1 : 0 }}
                    // Filling runs left to right, emptying right to left.
                    transition={{ ...base, delay: (filled ? index : STATUSES.length - 1 - index) * 0.06 }}
                  />
                </span>
                <span className={`mt-1.5 block truncate text-[11px] transition-colors ${stage === index ? 'font-semibold text-ink' : 'text-muted group-hover:text-ink'}`}>
                  {translateOption(status, t)}
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-center text-[11px] text-muted">{t('mockTryHint')}</p>

        {/* What the reporter would see at this stage. Fixed height, so the card doesn't jump. */}
        <div aria-live="polite" className="mt-3 min-h-[3.75rem] rounded-xl bg-bg-soft px-3 py-2.5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={stage}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={fast}
              className="flex items-start gap-2.5 text-xs leading-relaxed text-muted"
            >
              <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${stageColor.bg} ${stageColor.text}`}>
                <StageIcon size={14} />
              </span>
              <span className="pt-1">{t(note)}</span>
            </motion.p>
          </AnimatePresence>
        </div>
      </motion.figure>
    </div>
  );
}
