import React from 'react';
import { Sparkles, ShieldAlert, Copy, Languages, Loader2, ImageIcon } from 'lucide-react';
import SeverityBadge from './SeverityBadge.jsx';
import { useLanguage, translateOption, describeReviewReason, describePhotoCheck, describeThreshold } from '../context/LanguageContext.jsx';

// One classifier's calibrated confidence, its review threshold, and the runner-up label.
// Also used by ReportDetails.
export function ConfidenceBlock({ label, value, threshold, runnerUp, children }) {
  const { t } = useLanguage();
  const below = value != null && threshold != null && value < threshold;
  const thresholdText = describeThreshold(threshold, t);
  return (
    <div>
      <div className="text-muted text-xs mb-1">{label}</div>
      <div className={`font-medium ${below ? 'text-amber-400' : 'text-brand-400'}`}>
        {value != null ? `${value}%` : t('notAvailable')}
      </div>
      {thresholdText && <div className="text-muted text-xs mt-0.5">{thresholdText}</div>}
      {runnerUp && (
        <div className="text-muted text-xs">
          {t('runnerUp')}: {translateOption(runnerUp.label, t)} {runnerUp.confidence}%
        </div>
      )}
      {children}
    </div>
  );
}

function DuplicateResult({ assessment, t }) {
  if (assessment.duplicateCheckError) return t('duplicateCheckUnavailable');
  if (assessment.possibleDuplicate == null) return '—';
  return assessment.possibleDuplicate ? t('similarReportFound') : t('no');
}

export default function AIAssessmentCard({ assessment, loading }) {
  const { t } = useLanguage();
  if (loading) {
    return (
      <div className="bg-bg-card border border-border rounded-2xl p-5 flex items-center gap-3 text-muted text-sm">
        <Loader2 size={18} className="animate-spin text-brand-400" />
        {t('analyzingWithAI')}
      </div>
    );
  }

  if (!assessment) return null;

  if (assessment.unavailable) {
    return (
      <div className="bg-bg-card border border-dashed border-border rounded-2xl p-5 text-sm text-muted space-y-3">
        <p>{t('aiTemporarilyUnavailable')}</p>
        <div>
          <div className="text-xs mb-1 flex items-center gap-1"><Copy size={12}/> {t('possibleDuplicate')}</div>
          <div className="font-medium text-ink"><DuplicateResult assessment={assessment} t={t} /></div>
        </div>
      </div>
    );
  }

  const {
    category, severity, categoryConfidence, severityConfidence, textSeverityConfidence,
    categoryThreshold, severityThreshold, categoryRunnerUp, severityRunnerUp, calibrated,
    detectedLanguage, needsReview, reviewReasons = [], reasoning, photo,
  } = assessment;
  const langLabel = { en: 'English', fil: 'Filipino' }[detectedLanguage] || 'English';
  const reasonTexts = reviewReasons.map((reason) => describeReviewReason(reason, t)).filter(Boolean);

  return (
    <div className="bg-bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-brand-500/15 text-brand-400 flex items-center justify-center">
            <Sparkles size={16} />
          </div>
          <h3 className="font-semibold">{t('aiAssessmentNLP')}</h3>
        </div>
        <span className="text-xs px-2 py-0.5 rounded-full bg-brand-500/15 text-brand-400">
          {t('nlpModel')}
        </span>
      </div>
      <p className="text-xs text-muted mb-4">
        {t('generatedByNLP')}
        {!calibrated && <span className="block mt-1 text-amber-400">{t('uncalibratedModel')}</span>}
      </p>
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <div className="text-muted text-xs mb-1">{t('predictedCategory')}</div>
          <div className="font-medium">{translateOption(category, t)}</div>
        </div>
        <div>
          <div className="text-muted text-xs mb-1">{t('severity')}</div>
          <SeverityBadge severity={severity} />
        </div>
        <ConfidenceBlock
          label={t('categoryConfidence')}
          value={categoryConfidence}
          threshold={categoryThreshold}
          runnerUp={categoryRunnerUp}
        />
        <ConfidenceBlock
          label={t('severityConfidence')}
          value={severityConfidence}
          threshold={severityThreshold}
          runnerUp={severityRunnerUp}
        >
          {textSeverityConfidence != null && textSeverityConfidence !== severityConfidence && (
            <div className="text-muted text-xs">{t('textModel')}: {textSeverityConfidence}%</div>
          )}
        </ConfidenceBlock>
        <div>
          <div className="text-muted text-xs mb-1 flex items-center gap-1"><ImageIcon size={12}/> {t('photoCheck')}</div>
          <div className="font-medium">{describePhotoCheck(assessment, t)}</div>
          {photo?.observation && <div className="text-muted text-xs mt-0.5">{photo.observation}</div>}
        </div>
        {detectedLanguage && <div>
          <div className="text-muted text-xs mb-1 flex items-center gap-1"><Languages size={12}/> {t('detectedLanguage')}</div>
          <div className="font-medium">{langLabel}</div>
        </div>}
        <div>
          <div className="text-muted text-xs mb-1 flex items-center gap-1"><Copy size={12}/> {t('possibleDuplicate')}</div>
          <div className="font-medium"><DuplicateResult assessment={assessment} t={t} /></div>
        </div>
      </div>
      {needsReview && (
        <div className="mt-4 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-xl p-3 text-sm">
          <div className="flex items-center gap-2 font-medium">
            <ShieldAlert size={16} /> {t('needsReviewWarning')}
          </div>
          {reasonTexts.length > 0 && (
            <ul className="mt-1 ml-6 list-disc space-y-0.5">
              {reasonTexts.map((text) => <li key={text}>{text}</li>)}
            </ul>
          )}
        </div>
      )}
      {reasoning && (
        <div className="mt-4 text-sm">
          <div className="text-muted text-xs mb-1">{t('aiReasoning')}</div>
          <p className="text-ink">{reasoning}</p>
        </div>
      )}
    </div>
  );
}
