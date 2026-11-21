import React, { useId, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles, ShieldAlert, Copy, Languages, ImageIcon, ChevronDown, Info } from 'lucide-react';
import SeverityBadge from './SeverityBadge.jsx';
import Collapse from './Collapse.jsx';
import { Spinner } from './Spinner.jsx';
import { useLanguage, translateOption, describeReviewReason, describePhotoCheck, describeThreshold } from '../context/LanguageContext.jsx';
import { fast } from '../lib/transitions';

// One classifier's calibrated confidence, its review threshold, and the runner-up label.
// Also used by ReportDetails.
export function ConfidenceBlock({ label, value, threshold, runnerUp, children }) {
  const { t } = useLanguage();
  const below = value != null && threshold != null && value < threshold;
  const thresholdText = describeThreshold(threshold, t);
  return (
    <div>
      <div className="mb-1 text-xs text-muted">{label}</div>
      <div className={`font-medium ${below ? 'text-warning' : 'text-accent'}`}>
        {value != null ? `${value}%` : t('notAvailable')}
      </div>
      {thresholdText && <div className="mt-0.5 text-xs text-muted">{thresholdText}</div>}
      {runnerUp && (
        <div className="text-xs text-muted">
          {t('runnerUp')}: {translateOption(runnerUp.label, t)} {runnerUp.confidence}%
        </div>
      )}
      {children}
    </div>
  );
}

// Plain-language confidence for reporters: the weaker of the two model scores decides.
function confidenceLevel(assessment) {
  const values = [assessment.categoryConfidence, assessment.severityConfidence].filter((value) => value != null);
  if (values.length === 0) return null;
  const lowest = Math.min(...values);
  if (lowest >= 80) return 'confidenceHigh';
  if (lowest >= 60) return 'confidenceMedium';
  return 'confidenceLow';
}

function DuplicateResult({ assessment, t }) {
  if (assessment.duplicateCheckError) return <span className="text-warning">{t('duplicateCheckFailedShort')}</span>;
  if (assessment.possibleDuplicate == null) return '—';
  return assessment.possibleDuplicate ? t('similarReportFound') : t('noSimilarReports');
}

function LoadingCard() {
  const { t } = useLanguage();
  return (
    <div role="status" className="card flex items-center gap-3 p-5 text-sm text-muted">
      <Spinner className="text-accent" />
      {t('analyzingWithAI')}
    </div>
  );
}

function UnavailableCard({ assessment }) {
  const { t } = useLanguage();
  return (
    <div className="card space-y-3 border-dashed p-5 text-sm text-muted">
      <p>{t('aiTemporarilyUnavailable')}</p>
      <div>
        <div className="mb-1 flex items-center gap-1 text-xs"><Copy size={12} aria-hidden="true" /> {t('similarReports')}</div>
        <div className="font-medium text-ink"><DuplicateResult assessment={assessment} t={t} /></div>
      </div>
    </div>
  );
}

export default function AIAssessmentCard({ assessment, loading }) {
  const view = loading ? 'loading' : !assessment ? null : assessment.unavailable ? 'unavailable' : 'result';

  return (
    <AnimatePresence mode="wait" initial={false}>
      {view && (
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={fast}
        >
          {view === 'loading' && <LoadingCard />}
          {view === 'unavailable' && <UnavailableCard assessment={assessment} />}
          {view === 'result' && <ResultCard assessment={assessment} />}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ResultCard({ assessment }) {
  const { t } = useLanguage();
  const [showDetails, setShowDetails] = useState(false);
  const detailsId = useId();

  const {
    category, severity, categoryConfidence, severityConfidence, textSeverityConfidence,
    categoryThreshold, severityThreshold, categoryRunnerUp, severityRunnerUp, calibrated,
    detectedLanguage, needsReview, reviewReasons = [], reasoning, photo,
  } = assessment;
  const langLabel = { en: 'English', fil: 'Filipino' }[detectedLanguage] || 'English';
  const reasonTexts = reviewReasons.map((reason) => describeReviewReason(reason, t)).filter(Boolean);
  const level = confidenceLevel(assessment);

  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500/15 text-accent">
            <Sparkles size={16} />
          </span>
          <h3 className="font-semibold">{t('aiSuggestionTitle')}</h3>
        </div>
        <span className="rounded-full bg-brand-500/15 px-2 py-0.5 text-xs text-accent">{t('nlpModel')}</span>
      </div>
      <p className="mb-4 text-sm text-muted">{t('aiSuggestionIntro')}</p>

      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt className="mb-1 text-xs text-muted">{t('suggestedCategory')}</dt>
          <dd className="font-medium">{translateOption(category, t)}</dd>
        </div>
        <div>
          <dt className="mb-1 text-xs text-muted">{t('suggestedSeverity')}</dt>
          <dd><SeverityBadge severity={severity} /></dd>
        </div>
        <div>
          <dt className="mb-1 text-xs text-muted">{t('confidence')}</dt>
          <dd className="font-medium">{level ? t(level) : t('notAvailable')}</dd>
        </div>
        <div>
          <dt className="mb-1 flex items-center gap-1 text-xs text-muted"><Copy size={12} aria-hidden="true" /> {t('similarReports')}</dt>
          <dd className="font-medium"><DuplicateResult assessment={assessment} t={t} /></dd>
        </div>
      </dl>

      {assessment.possibleDuplicate && (
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-sm text-info">
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> {t('similarReportExplain')}
        </p>
      )}

      {needsReview && (
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-warning">
          <ShieldAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> {t('aiNeedsReviewPlain')}
        </p>
      )}

      <button
        type="button"
        onClick={() => setShowDetails((value) => !value)}
        aria-expanded={showDetails}
        aria-controls={detailsId}
        className="mt-4 inline-flex items-center gap-1 rounded-lg text-sm font-medium text-accent hover:underline"
      >
        {showDetails ? t('hideTechnicalDetails') : t('showTechnicalDetails')}
        <ChevronDown size={16} aria-hidden="true" className={`transition-transform ${showDetails ? 'rotate-180' : ''}`} />
      </button>

      <Collapse open={showDetails} id={detailsId} className="mt-4 space-y-4 border-t border-border pt-4">
        <p className="text-xs text-muted">
          {t('generatedByNLP')}
          {!calibrated && <span className="mt-1 block text-warning">{t('uncalibratedModel')}</span>}
        </p>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <ConfidenceBlock label={t('categoryConfidence')} value={categoryConfidence} threshold={categoryThreshold} runnerUp={categoryRunnerUp} />
          <ConfidenceBlock label={t('severityConfidence')} value={severityConfidence} threshold={severityThreshold} runnerUp={severityRunnerUp}>
            {textSeverityConfidence != null && textSeverityConfidence !== severityConfidence && (
              <div className="text-xs text-muted">{t('textModel')}: {textSeverityConfidence}%</div>
            )}
          </ConfidenceBlock>
          <div>
            <div className="mb-1 flex items-center gap-1 text-xs text-muted"><ImageIcon size={12} aria-hidden="true" /> {t('photoCheck')}</div>
            <div className="font-medium">{describePhotoCheck(assessment, t)}</div>
            {photo?.observation && <div className="mt-0.5 text-xs text-muted">{photo.observation}</div>}
          </div>
          {detectedLanguage && (
            <div>
              <div className="mb-1 flex items-center gap-1 text-xs text-muted"><Languages size={12} aria-hidden="true" /> {t('detectedLanguage')}</div>
              <div className="font-medium">{langLabel}</div>
            </div>
          )}
        </div>
        {reasonTexts.length > 0 && (
          <div className="text-sm">
            <div className="mb-1 text-xs text-muted">{t('needsReviewWarning')}</div>
            <ul className="ml-5 list-disc space-y-0.5 text-ink">
              {reasonTexts.map((text) => <li key={text}>{text}</li>)}
            </ul>
          </div>
        )}
        {reasoning && (
          <div className="text-sm">
            <div className="mb-1 text-xs text-muted">{t('aiReasoning')}</div>
            <p className="text-ink">{reasoning}</p>
          </div>
        )}
      </Collapse>
    </div>
  );
}
