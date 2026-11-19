import React from 'react';
import { Sparkles, ShieldAlert, Copy, Languages, Loader2, Lightbulb } from 'lucide-react';
import SeverityBadge from './SeverityBadge.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';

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
      <div className="bg-bg-card border border-dashed border-border rounded-2xl p-5 text-sm text-muted">
        {t('aiTemporarilyUnavailable')}
      </div>
    );
  }

  const { category, severity, confidence, detectedLanguage, possibleDuplicate, anomaly, source, reasoning, safetyTip } = assessment;
  const langLabel = { en: 'English', fil: 'Filipino' }[detectedLanguage] || 'English';
  const isLive = source === 'gemini';
  const isNlp = source === 'nlp';

  return (
    <div className="bg-bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-brand-500/15 text-brand-400 flex items-center justify-center">
            <Sparkles size={16} />
          </div>
          <h3 className="font-semibold">{isNlp ? t('aiAssessmentNLP') : isLive ? t('aiAssessmentGemini') : t('simulatedAIAssessment')}</h3>
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full ${isLive || isNlp ? 'bg-brand-500/15 text-brand-400' : 'bg-amber-500/15 text-amber-400'}`}>
          {isNlp ? t('nlpModel') : isLive ? t('live') : t('demoMode')}
        </span>
      </div>
      <p className="text-xs text-muted mb-4">
        {isNlp
          ? t('generatedByNLP')
          : isLive
          ? t('generatedByGemini')
          : t('simulatedLogic')}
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
        <div>
          <div className="text-muted text-xs mb-1">{t('confidence')}</div>
          <div className={`font-medium ${anomaly ? 'text-red-400' : 'text-brand-400'}`}>{confidence}%</div>
        </div>
        {detectedLanguage && <div>
          <div className="text-muted text-xs mb-1 flex items-center gap-1"><Languages size={12}/> {t('detectedLanguage')}</div>
          <div className="font-medium">{langLabel}</div>
        </div>}
        <div>
          <div className="text-muted text-xs mb-1 flex items-center gap-1"><Copy size={12}/> {t('possibleDuplicate')}</div>
          <div className="font-medium">
            {assessment.duplicateCheckError
              ? t('duplicateCheckUnavailable')
              : possibleDuplicate ? t('similarReportFound') : t('no')}
          </div>
        </div>
      </div>
      {anomaly && (
        <div className="mt-4 flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-3 text-sm">
          <ShieldAlert size={16} />
          {t('anomalyWarning')}
        </div>
      )}
      {reasoning && (
        <div className="mt-4 text-sm">
          <div className="text-muted text-xs mb-1">{t('aiReasoning')}</div>
          <p className="text-ink">{reasoning}</p>
        </div>
      )}
      {safetyTip && (
        <div className="mt-3 flex items-start gap-2 bg-brand-500/10 border border-brand-500/20 text-brand-300 rounded-xl p-3 text-sm">
          <Lightbulb size={16} className="mt-0.5 shrink-0" />
          {safetyTip}
        </div>
      )}
    </div>
  );
}
