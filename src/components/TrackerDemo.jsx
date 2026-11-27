import React, { useEffect, useId, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from 'motion/react';
import { BadgeCheck, CheckCircle2, ChevronDown, MapPin, Search, Sparkles, Wrench } from 'lucide-react';
import Collapse from './Collapse.jsx';
import ReviewBadge from './ReviewBadge.jsx';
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

// The tag hangs from the centre of its hole, 1.5rem below its top edge.
const HOLE = '50% 1.5rem';
// Cut top corners, like a repair tag.
const TAG_SHAPE = 'polygon(1.75rem 0, calc(100% - 1.75rem) 0, 100% 1.75rem, 100% 100%, 0 100%, 0 1.75rem)';
// A real hole through the tag: the hero photo shows through it.
const HOLE_MASK = 'radial-gradient(circle at 50% 1.5rem, transparent 0.45rem, #000 calc(0.45rem + 0.5px))';
// A hairline edge and a soft shadow that follow the cut shape (box borders and shadows can't).
const TAG_EDGE = 'drop-shadow(0 0 1px rgb(var(--control-border-rgb) / 0.7)) drop-shadow(0 22px 28px rgba(0, 0, 0, 0.2))';
// An underdamped spring: the tag swings past level a couple of times and settles.
const SPRING = { type: 'spring', stiffness: 70, damping: 6 };
const SWING = { ...SPRING, delay: 0.25 };
// Dragging: degrees of tilt per pixel the pointer moves sideways, the furthest it tilts, and the
// fastest it spins when let go (degrees/second). Unlimited, a hard flick sends it flailing.
const DRAG_TILT = 0.12;
const MAX_TILT = 20;
const MAX_SPIN = 150;
const limit = (value, max) => Math.max(-max, Math.min(max, value));
// How long each stage shows while the demo plays by itself.
const AUTOPLAY_MS = 3000;

// The landing page's example report, drawn as a repair tag on a string. It swings in once when
// the page opens, then plays through the stages by itself until the visitor touches it. Visitors
// can drag it to swing it, click the progress steps, and open the AI's reasoning. With reduced
// motion: no swing, no autoplay, no dragging.
export default function TrackerDemo() {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const [playing, setPlaying] = useState(!reduceMotion);
  const [stage, setStage] = useState(reduceMotion ? 1 : 0);
  const [showReason, setShowReason] = useState(false);
  const reasonId = useId();
  const rotate = useMotionValue(0);
  const { icon: StageIcon, note } = STAGES[stage];
  const stageColor = STATUS_COLOR[STATUSES[stage]];

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => setStage((current) => (current + 1) % STAGES.length), AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [playing]);

  // Any touch, click or keyboard focus on the tag stops the autoplay for good.
  const stopPlaying = () => setPlaying(false);

  // Swinging by hand: the tag pivots on its hole and springs back when let go. Only sideways
  // drags swing it (touch-action pan-y), so a vertical swipe on a phone still scrolls the page.
  const swingProps = reduceMotion ? { className: 'relative' } : {
    className: 'relative cursor-grab select-none active:cursor-grabbing',
    onPanStart: () => rotate.stop(),
    onPan: (_, info) => rotate.set(limit(rotate.get() - info.delta.x * DRAG_TILT, MAX_TILT)),
    onPanEnd: (_, info) => animate(rotate, 0, { ...SPRING, velocity: limit(-info.velocity.x * DRAG_TILT, MAX_SPIN) }),
  };

  return (
    <div className="relative mx-auto w-full max-w-sm pt-16 lg:max-w-xl">
      {/* The string runs behind the tag and ends in its hole. It stays still; the tag pivots on it. */}
      <span aria-hidden="true" className="absolute left-1/2 top-0 h-[5.5rem] w-0.5 -translate-x-1/2 rounded-full bg-ink/50" />
      <motion.figure
        initial={reduceMotion ? false : { rotate: -9 }}
        animate={{ rotate: 0 }}
        transition={SWING}
        style={{ rotate, transformOrigin: HOLE, filter: TAG_EDGE, touchAction: reduceMotion ? undefined : 'pan-y' }}
        onPointerDown={stopPlaying}
        onFocus={stopPlaying}
        {...swingProps}
      >
        <figcaption className="sr-only">{t('mockAlt')}</figcaption>
        <div
          className="relative bg-bg-card px-5 pb-5 pt-12 sm:px-6 sm:pb-6"
          style={{ clipPath: TAG_SHAPE, WebkitMaskImage: HOLE_MASK, maskImage: HOLE_MASK }}
        >
          {/* The eyelet: a metal ring around the hole. */}
          <span aria-hidden="true" className="absolute left-1/2 top-6 h-[1.4rem] w-[1.4rem] -translate-x-1/2 -translate-y-1/2 rounded-full border-[0.25rem] border-control/40" />

          <div className="flex items-end justify-between gap-3 border-b border-dashed border-control/60 pb-3">
            <span aria-hidden="true" className="report-no text-4xl font-semibold leading-none text-ink">142</span>
            <SeverityBadge severity="Severe" />
          </div>

          {/* On desktop the AI box sits beside the title, so the wider tag is about as tall as it is
              wide and fits on screen with the hero text. */}
          <div className="lg:grid lg:grid-cols-2 lg:gap-5">
            <div>
              <p className="mt-4 font-display text-xl font-semibold leading-snug text-ink">{t('mockReportTitle')}</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                <MapPin size={14} aria-hidden="true" className="shrink-0" /> {t('mockReportPlace')}
              </p>
            </div>

            <div className="mt-4 rounded-lg border border-border bg-bg-soft/70 p-3.5">
              {/* Staff check the AI before anyone acts: "Being verified" until the report leaves review.
                  Both badges are the same height, and on desktop the badge always sits under the label
                  (in the narrower box only the longer one would wrap), so the tag doesn't jump while
                  the demo plays. */}
              <div className="flex flex-wrap items-center justify-between gap-2 lg:flex-col lg:items-start">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-accent">
                  <Sparkles size={13} aria-hidden="true" /> {t('aiSuggestionTitle')}
                </p>
                {stage === 0 ? (
                  <ReviewBadge audience="student" />
                ) : (
                  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-brand-500/15 px-2 py-0.5 text-xs font-semibold text-accent">
                    <BadgeCheck size={12} aria-hidden="true" /> {t('mockStaffConfirmed')}
                  </span>
                )}
              </div>
              <dl className="mt-2.5 space-y-2 text-sm">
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
              <button
                type="button"
                onClick={() => setShowReason((value) => !value)}
                aria-expanded={showReason}
                aria-controls={reasonId}
                className="mt-2.5 inline-flex items-center gap-1 rounded-md text-xs font-semibold text-accent hover:underline"
              >
                {t('aiReasoning')}
                <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${showReason ? 'rotate-180' : ''}`} />
              </button>
              <Collapse open={showReason} id={reasonId} className="pt-1.5 text-xs leading-relaxed text-muted">
                {t('mockAiReason')}
              </Collapse>
            </div>
          </div>

          {/* Clickable progress steps: the stripe fills left to right up to the chosen stage. */}
          <div role="group" aria-label={t('mockTryHint')} className="mt-4 grid grid-cols-3 gap-1">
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
                  <span className="block h-2 overflow-hidden rounded-[2px] bg-border">
                    <motion.span
                      className="block h-full origin-left bg-brand-600"
                      initial={false}
                      animate={{ scaleX: filled ? 1 : 0 }}
                      // Filling runs left to right, emptying right to left.
                      transition={{ ...base, delay: (filled ? index : STATUSES.length - 1 - index) * 0.06 }}
                    />
                  </span>
                  <span className={`mt-1.5 block truncate font-display text-xs transition-colors ${stage === index ? 'font-semibold text-ink' : 'text-muted group-hover:text-ink'}`}>
                    {translateOption(status, t)}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-center text-xs text-muted">{t('mockTryHint')}</p>

          {/* What the reporter would see at this stage. Fixed height with room for two lines, so the tag doesn't jump. */}
          {/* Silent while the demo plays by itself, so screen readers don't announce it every few seconds. */}
          <div aria-live={playing ? 'off' : 'polite'} className="mt-3 min-h-[4rem] rounded-lg bg-bg-soft px-3 py-2.5">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={stage}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={fast}
                className="flex items-start gap-2.5 text-xs leading-relaxed text-muted"
              >
                <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${stageColor.bg} ${stageColor.border} ${stageColor.text}`}>
                  <StageIcon size={14} />
                </span>
                <span className="pt-1">{t(note)}</span>
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
      </motion.figure>
    </div>
  );
}
