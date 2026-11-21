import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Calendar, Sparkles, Send, ShieldAlert } from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import Timeline from '../components/Timeline.jsx';
import { ConfidenceBlock } from '../components/AIAssessmentCard.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage, translateOption, describeReviewReason, describePhotoCheck } from '../context/LanguageContext.jsx';

export default function ReportDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { reports, addComment, isLoading } = useReports();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [comment, setComment] = useState('');

  const report = reports.find((r) => r.id === id);
  const reportLocation = report?.zone
    ? [translateOption(report.zone, t), report.floor, report.room].filter(Boolean).join(' · ')
    : [report?.building, report?.floor, report?.room].filter(Boolean).join(' · ');

  if (isLoading) {
    return <div className="text-center py-20 text-muted">Loading report…</div>;
  }

  if (!report) {
    return (
      <div className="text-center py-20">
        <p className="text-muted mb-4">Report not found.</p>
        <button onClick={() => navigate('/report-tracking')} className="text-brand-400 hover:underline">Back to Report Tracking</button>
      </div>
    );
  }

  const submitComment = async () => {
    if (!comment.trim()) return;
    const saved = await addComment(report.id, user?.name || 'You', comment.trim());
    if (saved) setComment('');
  };

  const ai = report.aiAssessment;
  const reviewReasonTexts = (ai?.reviewReasons || [])
    .map((reason) => describeReviewReason(reason, t))
    .filter(Boolean);

  return (
    <div>
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-muted hover:text-ink text-sm mb-4">
        <ArrowLeft size={16} /> Back
      </button>

      {report.needsReview && (
        <div className="mb-4 bg-amber-500/10 border border-amber-500/40 text-amber-400 rounded-xl p-3 text-sm">
          <div className="flex items-center gap-2 font-medium">
            <ShieldAlert size={16} /> The AI suggestion for this report needs staff review.
          </div>
          {reviewReasonTexts.length > 0 && (
            <ul className="mt-1 ml-6 list-disc space-y-0.5">
              {reviewReasonTexts.map((text) => <li key={text}>{text}</li>)}
            </ul>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <span className="text-brand-400 font-mono text-sm">{report.id}</span>
            <StatusBadge status={report.status} />
            <SeverityBadge severity={report.severity} />
            {report.needsReview && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-semibold flex items-center gap-1">
                <ShieldAlert size={12} /> {t('needsReview')}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold">{report.title}</h1>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-3">Report Information</h3>
            <p className="text-muted text-sm mb-4">{report.description}</p>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div><div className="text-muted text-xs mb-1">Category</div><div>{report.category}</div></div>
              <div><div className="text-muted text-xs mb-1 flex items-center gap-1"><Building2 size={12}/> Location</div><div>{reportLocation}</div></div>
              {report.locationDetails && <div><div className="text-muted text-xs mb-1">Additional Location Details</div><div>{report.locationDetails}</div></div>}
              <div><div className="text-muted text-xs mb-1 flex items-center gap-1"><Calendar size={12}/> Date Submitted</div><div>{report.date}</div></div>
              <div><div className="text-muted text-xs mb-1">Reporter</div><div>{report.anonymous ? 'Anonymous' : report.reporter}</div></div>
              {report.isDuplicate && (
                <div><div className="text-muted text-xs mb-1">Duplicate Of</div><div className="text-pink-400">{report.duplicateOf || 'Under review'}</div></div>
              )}
            </div>
          </div>

          {report.images > 0 && (
            <div className="bg-bg-card border border-border rounded-2xl p-5">
              <h3 className="font-semibold mb-3">Evidence Images</h3>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {report.imageFiles.map((image) => (
                  <a key={image.id} href={image.url} target="_blank" rel="noreferrer" className="block">
                    <img src={image.url} alt={image.name} className="h-24 w-full rounded-xl border border-border object-cover" />
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-2 flex items-center gap-2"><Sparkles size={16} className="text-brand-400"/> AI Assessment</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              {ai?.severityThreshold != null ? (
                <>
                  <ConfidenceBlock
                    label={t('categoryConfidence')}
                    value={ai.categoryConfidence}
                    threshold={ai.categoryThreshold}
                    runnerUp={ai.categoryRunnerUp}
                  />
                  <ConfidenceBlock
                    label={t('severityConfidence')}
                    value={report.aiConfidence}
                    threshold={ai.severityThreshold}
                    runnerUp={ai.severityRunnerUp}
                  >
                    {ai.textSeverityConfidence != null && ai.textSeverityConfidence !== report.aiConfidence && (
                      <div className="text-muted text-xs">{t('textModel')}: {ai.textSeverityConfidence}%</div>
                    )}
                  </ConfidenceBlock>
                </>
              ) : (
                // Reports saved before per-model thresholds: one combined score.
                <ConfidenceBlock label={t('confidence')} value={report.aiConfidence}>
                  {ai?.textConfidence != null && ai.textConfidence !== report.aiConfidence && (
                    <div className="text-muted text-xs">{t('textModel')}: {ai.textConfidence}%</div>
                  )}
                </ConfidenceBlock>
              )}
              {ai && (
                <div><div className="text-muted text-xs mb-1">{t('photoCheck')}</div><div>{describePhotoCheck(ai, t)}</div></div>
              )}
              {ai?.reporterSeverity && (
                <div><div className="text-muted text-xs mb-1">Reporter's severity</div><SeverityBadge severity={ai.reporterSeverity} /></div>
              )}
              <div><div className="text-muted text-xs mb-1">Possible Duplicate</div><div>{report.isDuplicate ? 'Yes' : 'No'}</div></div>
              <div><div className="text-muted text-xs mb-1">Staff review</div><div>{report.needsReview ? 'Needed' : 'Not needed'}</div></div>
            </div>
            {ai?.photo?.observation && (
              <p className="text-muted text-xs mt-3">Photo: {ai.photo.observation}</p>
            )}
          </div>

          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-4">Comments</h3>
            <div className="space-y-4 mb-4">
              {(report.comments || []).length === 0 && <p className="text-muted text-sm">No comments yet.</p>}
              {(report.comments || []).map((c, i) => (
                <div key={i} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center text-xs font-bold shrink-0">
                    {(c.author || 'User').split(' ').map((p) => p[0]).join('').slice(0, 2)}
                  </div>
                  <div>
                    <div className="text-sm font-medium">{c.author || 'User'} <span className="text-muted font-normal text-xs">· {c.date}</span></div>
                    <div className="text-sm text-muted">{c.text}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitComment()}
                placeholder="Add a comment..."
                className="flex-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
              />
              <button onClick={submitComment} className="bg-brand-600 hover:bg-brand-500 text-white px-4 rounded-xl flex items-center gap-1">
                <Send size={14} />
              </button>
            </div>
          </div>
        </div>

        <div className="bg-bg-card border border-border rounded-2xl p-5 h-fit">
          <h3 className="font-semibold mb-4">Status Timeline</h3>
          <Timeline steps={report.timeline || []} />
        </div>
      </div>
    </div>
  );
}
