import React, { useEffect, useId, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, Calendar, Sparkles, Send, ShieldAlert, SearchX, ExternalLink, MessageSquare, Trash2 } from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import Timeline from '../components/Timeline.jsx';
import Modal from '../components/Modal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import PhotoGrid from '../components/PhotoGrid.jsx';
import DeleteReportDialog from '../components/DeleteReportDialog.jsx';
import ReviewBadge from '../components/ReviewBadge.jsx';
import { Field } from '../components/Field.jsx';
import { PageLoader } from '../components/Spinner.jsx';
import { DetailsSkeleton } from '../components/Skeleton.jsx';
import { ConfidenceBlock } from '../components/AIAssessmentCard.jsx';
import { reportLocation } from '../components/ReportCard.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLanguage, translateOption, describeReviewReason, describePhotoCheck } from '../context/LanguageContext.jsx';
import { STATUSES, SEVERITIES, normalizeSeverity, normalizeStatus } from '../lib/mockData';
import { canAdminDelete, isStaff, reportsPathFor } from '../lib/roles';
import { formatDateTime } from '../lib/format';
import TimeAgo from '../components/TimeAgo.jsx';
import { isPendingReview } from '../lib/review';
import useDocumentTitle from '../lib/useDocumentTitle';

function StaffActions({ report, canEditSeverity, onDelete }) {
  const { updateReport, addComment } = useReports();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const [status, setStatus] = useState(normalizeStatus(report.status));
  const [severity, setSeverity] = useState(normalizeSeverity(report.severity));
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setStatus(normalizeStatus(report.status));
    setSeverity(normalizeSeverity(report.severity));
  }, [report.status, report.severity]);

  const changes = {};
  if (status !== normalizeStatus(report.status)) changes.status = status;
  if (canEditSeverity && severity !== normalizeSeverity(report.severity)) changes.severity = severity;
  const dirty = Object.keys(changes).length > 0 || note.trim() !== '';

  const save = async () => {
    if (!dirty || saving) return;
    setSaving(true);
    try {
      if (Object.keys(changes).length && !(await updateReport(report.id, changes))) return;
      if (note.trim() && !(await addComment(report.id, null, note.trim()))) return;
      setNote('');
      addToast(t('caseUpdated', { id: report.id }), 'success');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card p-5">
      <h2 className="mb-4 font-semibold">{t('manageReport')}</h2>
      <div className="space-y-4">
        <Field label={t('status')}>
          {(props) => (
            <select {...props} value={status} onChange={(event) => setStatus(event.target.value)} className="input">
              {STATUSES.map((value) => <option key={value} value={value}>{translateOption(value, t)}</option>)}
            </select>
          )}
        </Field>
        {canEditSeverity && (
          <Field label={t('severity')}>
            {(props) => (
              <select {...props} value={severity} onChange={(event) => setSeverity(event.target.value)} className="input">
                {SEVERITIES.map((value) => <option key={value} value={value}>{translateOption(value, t)}</option>)}
              </select>
            )}
          </Field>
        )}
        <Field label={<>{t('noteForReporter')} <span className="font-normal text-muted">({t('optional')})</span></>} hint={t('noteForReporterHint')}>
          {(props) => <textarea {...props} rows={3} value={note} onChange={(event) => setNote(event.target.value)} className="input" />}
        </Field>
        <button type="button" onClick={save} disabled={!dirty || saving} className="btn btn-primary w-full">
          {saving ? t('saving') : t('saveChanges')}
        </button>
        {onDelete && (
          <div className="border-t border-border pt-4">
            <button type="button" onClick={onDelete} className="btn w-full border border-red-500/40 text-danger hover:bg-red-500/10">
              <Trash2 size={16} aria-hidden="true" /> {t('deleteReport')}
            </button>
            <p className="field-hint">{t('deleteReportHint')}</p>
          </div>
        )}
      </div>
    </section>
  );
}

function StatusPanel({ report, staff, canEditSeverity, onDelete }) {
  const { t } = useLanguage();
  return (
    <div className="space-y-6">
      {staff && <StaffActions report={report} canEditSeverity={canEditSeverity} onDelete={onDelete} />}
      <section className="card p-5">
        <h2 className="mb-4 font-semibold">{t('statusTimeline')}</h2>
        <Timeline events={report.timeline || []} status={report.status} />
      </section>
    </div>
  );
}

export default function ReportDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { reports, addComment, isLoading } = useReports();
  const { user } = useAuth();
  const { t, lang } = useLanguage();
  const commentId = useId();
  const [comment, setComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  // True while an admin delete is in flight, so the page shows a loader instead of "not found".
  const [leaving, setLeaving] = useState(false);

  const staff = isStaff(user?.role);
  const listPath = reportsPathFor(user?.role);
  const report = reports.find((item) => item.id === id);
  useDocumentTitle(report ? `${report.id} · ${report.title}` : isLoading ? null : t('reportNotFound'));

  // Go back inside the app when possible; when the page was opened directly (link, notification), go to the list.
  const goBack = () => {
    if (location.key !== 'default') navigate(-1);
    else navigate(listPath);
  };

  // Only show the loader on first load, so posting a comment doesn't blank the page.
  if (isLoading && !report) return <DetailsSkeleton label={t('loadingReport')} />;
  if (leaving && !report) return <PageLoader label={t('deletingReport')} />;

  if (!report) {
    return (
      <EmptyState
        icon={SearchX}
        title={t('reportNotFound')}
        description={t('reportNotFoundBody')}
        action={<Link to={listPath} className="btn btn-primary">{t('backToReports')}</Link>}
      />
    );
  }

  const submitComment = async (event) => {
    event?.preventDefault();
    const text = comment.trim();
    if (!text || postingComment) return;
    setPostingComment(true);
    try {
      const saved = await addComment(report.id, user?.name || 'You', text);
      if (saved) setComment('');
    } finally {
      setPostingComment(false);
    }
  };

  // Admins can delete before repair work starts; the panel shows the button only then.
  const openDelete = canAdminDelete(user, report) ? () => setDeleteTarget(report) : undefined;

  const ai = report.aiAssessment;
  const reviewReasonTexts = (ai?.reviewReasons || []).map((reason) => describeReviewReason(reason, t)).filter(Boolean);
  const viewerIsOwner = report.ownerId === user?.id;
  // Emphasized only until the report is resolved; the AI section keeps the flag for the record.
  const pendingReview = isPendingReview(report);
  const showStudentReview = pendingReview && !staff && viewerIsOwner;
  const focusCommentBox = () => {
    const box = document.getElementById(commentId);
    if (!box) return;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    box.focus({ preventScroll: true });
  };
  const duplicateTarget = report.duplicateOf
    ? reports.find((item) => item.id === report.duplicateOf || item.databaseId === report.duplicateOf)
    : null;

  const commentAuthor = (entry) => {
    const byReporter = entry.authorId && entry.authorId === report.ownerId;
    // Keep an anonymous reporter anonymous to everyone except themselves.
    const name = byReporter && report.anonymous && !viewerIsOwner ? t('anonymousReporter') : (entry.author || t('user'));
    return { name, role: entry.authorId ? (byReporter ? t('reporterRole') : t('staffRole')) : null };
  };

  return (
    <div>
      <button type="button" onClick={goBack} className="mb-4 inline-flex items-center gap-1 rounded-lg text-sm text-muted transition hover:text-ink">
        <ArrowLeft size={16} aria-hidden="true" /> {t('back')}
      </button>

      {staff && pendingReview && (
        <div className="mb-4 rounded-xl border border-amber-500/40 border-l-4 border-l-amber-500 bg-amber-500/10 p-3 text-sm text-warning">
          <div className="flex items-center gap-2 font-medium">
            <ShieldAlert size={16} aria-hidden="true" /> {t('aiNeedsStaffReviewBanner')}
          </div>
          {reviewReasonTexts.length > 0 && (
            <ul className="ml-6 mt-1 list-disc space-y-0.5">
              {reviewReasonTexts.map((text) => <li key={text}>{text}</li>)}
            </ul>
          )}
        </div>
      )}

      {showStudentReview && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-500/40 border-l-4 border-l-amber-500 bg-amber-500/10 p-3 text-sm">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 font-medium text-warning">
              <ShieldAlert size={16} aria-hidden="true" /> {t('studentReviewTitle')}
            </div>
            <p className="mt-1 text-ink">{t('studentReviewBody')}</p>
          </div>
          <button type="button" onClick={focusCommentBox} className="btn btn-sm btn-secondary shrink-0">
            <MessageSquare size={14} aria-hidden="true" /> {t('addDetails')}
          </button>
        </div>
      )}

      <div className="mb-6">
        <h1 className="text-2xl font-bold leading-snug [overflow-wrap:anywhere]">{report.title}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm text-muted">{report.id}</span>
          <StatusBadge status={report.status} />
          <SeverityBadge severity={report.severity} />
          {staff && pendingReview && <ReviewBadge />}
          {showStudentReview && <ReviewBadge audience="student" />}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">{t('reportInformation')}</h2>
            <p className="mb-5 whitespace-pre-line text-sm text-ink">{report.description}</p>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="mb-1 text-xs text-muted">{t('category')}</dt>
                <dd>{translateOption(report.category, t)}</dd>
              </div>
              <div>
                <dt className="mb-1 flex items-center gap-1 text-xs text-muted"><Building2 size={12} aria-hidden="true" /> {t('location')}</dt>
                <dd>{reportLocation(report, t) || t('notSpecified')}</dd>
              </div>
              {report.locationDetails && (
                <div>
                  <dt className="mb-1 text-xs text-muted">{t('additionalLocationDetails')}</dt>
                  <dd className="whitespace-pre-line">{report.locationDetails}</dd>
                </div>
              )}
              <div>
                <dt className="mb-1 flex items-center gap-1 text-xs text-muted"><Calendar size={12} aria-hidden="true" /> {t('dateSubmitted')}</dt>
                <dd>{formatDateTime(report.createdAt || report.date, lang)}</dd>
              </div>
              <div>
                <dt className="mb-1 text-xs text-muted">{t('reporter')}</dt>
                <dd>
                  {report.anonymous ? t('anonymous') : report.reporter}
                  {!report.anonymous && report.reporterAffiliation && (
                    <span className="text-muted"> · {translateOption(report.reporterAffiliation, t)}</span>
                  )}
                </dd>
              </div>
              {report.isDuplicate && (
                <div>
                  <dt className="mb-1 text-xs text-muted">{t('duplicateOfLabel')}</dt>
                  <dd>
                    {duplicateTarget
                      ? <Link to={`/reports/${duplicateTarget.id}`} className="link">{duplicateTarget.id} · {duplicateTarget.title}</Link>
                      : <span className="text-pink-700 dark:text-pink-400">{report.duplicateOf || t('underReviewShort')}</span>}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {report.images > 0 && (
            <section className="card p-5">
              <h2 className="mb-3 font-semibold">{t('reporterPhotosHeading')}</h2>
              <PhotoGrid images={report.imageFiles || []} onOpen={setLightbox} />
            </section>
          )}

          {report.repairImages > 0 && (
            <section className="card p-5">
              <h2 className="font-semibold">{t('repairEvidence')}</h2>
              <p className="mb-3 mt-1 text-xs text-muted">{t('repairEvidenceHint')}</p>
              <PhotoGrid images={report.repairFiles || []} onOpen={setLightbox} />
            </section>
          )}

          <div className="lg:hidden">
            <StatusPanel report={report} staff={staff} canEditSeverity={user?.role === 'admin'} onDelete={openDelete} />
          </div>

          {staff && (
            <section className="card p-5">
              <h2 className="mb-3 flex items-center gap-2 font-semibold">
                <Sparkles size={16} className="text-accent" aria-hidden="true" /> {t('aiAssessmentHeading')}
              </h2>
              {ai || report.aiConfidence != null ? (
                <>
                  <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                    {ai?.severityThreshold != null ? (
                      <>
                        <ConfidenceBlock label={t('categoryConfidence')} value={ai.categoryConfidence} threshold={ai.categoryThreshold} runnerUp={ai.categoryRunnerUp} />
                        <ConfidenceBlock label={t('severityConfidence')} value={report.aiConfidence} threshold={ai.severityThreshold} runnerUp={ai.severityRunnerUp}>
                          {ai.textSeverityConfidence != null && ai.textSeverityConfidence !== report.aiConfidence && (
                            <div className="text-xs text-muted">{t('textModel')}: {ai.textSeverityConfidence}%</div>
                          )}
                        </ConfidenceBlock>
                      </>
                    ) : (
                      // Reports saved before per-model thresholds: one combined score.
                      <ConfidenceBlock label={t('confidence')} value={report.aiConfidence}>
                        {ai?.textConfidence != null && ai.textConfidence !== report.aiConfidence && (
                          <div className="text-xs text-muted">{t('textModel')}: {ai.textConfidence}%</div>
                        )}
                      </ConfidenceBlock>
                    )}
                    {ai && (
                      <div>
                        <div className="mb-1 text-xs text-muted">{t('photoCheck')}</div>
                        <div>{describePhotoCheck(ai, t)}</div>
                      </div>
                    )}
                    {ai?.reporterSeverity && (
                      <div>
                        <div className="mb-1 text-xs text-muted">{t('reporterSeverity')}</div>
                        <SeverityBadge severity={ai.reporterSeverity} />
                      </div>
                    )}
                    <div>
                      <div className="mb-1 text-xs text-muted">{t('possibleDuplicate')}</div>
                      <div>{report.isDuplicate ? t('yes') : t('no')}</div>
                    </div>
                    <div>
                      <div className="mb-1 text-xs text-muted">{t('staffReview')}</div>
                      <div>{report.needsReview ? t('reviewNeeded') : t('reviewNotNeeded')}</div>
                    </div>
                  </div>
                  {ai?.photo?.observation && (
                    <p className="mt-3 text-xs text-muted">{t('photoObservation', { text: ai.photo.observation })}</p>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted">{t('noAiAssessment')}</p>
              )}
            </section>
          )}

          <section className="card p-5" aria-labelledby={`${commentId}-heading`}>
            <h2 id={`${commentId}-heading`} className="mb-4 font-semibold">{t('comments')}</h2>
            {(report.comments || []).length === 0 ? (
              <p className="mb-4 flex items-center gap-2 text-sm text-muted">
                <MessageSquare size={14} aria-hidden="true" /> {t('noCommentsYet')}
              </p>
            ) : (
              <ul className="mb-5 space-y-4">
                {report.comments.map((entry, index) => {
                  const author = commentAuthor(entry);
                  return (
                    <li key={entry.id || index} className="flex gap-3">
                      <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500/15 text-xs font-bold text-accent">
                        {author.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
                          {author.name}
                          {author.role && (
                            <span className="rounded-full bg-bg-soft px-2 py-0.5 text-[11px] font-medium text-muted">{author.role}</span>
                          )}
                          <TimeAgo value={entry.createdAt || entry.date} className="text-xs font-normal text-muted" />
                        </div>
                        <p className="mt-0.5 whitespace-pre-line break-words text-sm text-ink">{entry.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <form onSubmit={submitComment} className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <div className="flex-1">
                <label htmlFor={commentId} className="sr-only">{t('addComment')}</label>
                <textarea
                  id={commentId}
                  rows={2}
                  maxLength={5000}
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) submitComment(event);
                  }}
                  placeholder={t('addCommentPlaceholder')}
                  aria-describedby={`${commentId}-hint`}
                  className="input resize-y"
                />
                <p id={`${commentId}-hint`} className="field-hint">{t('commentShortcutHint')}</p>
              </div>
              <button type="submit" disabled={!comment.trim() || postingComment} className="btn btn-primary">
                <Send size={14} aria-hidden="true" /> {postingComment ? t('sending') : t('send')}
              </button>
            </form>
          </section>
        </div>

        <aside className="hidden lg:block">
          {/* Stays in view while scrolling a long report; scrolls on its own if taller than the screen. */}
          <div className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pb-1">
            <StatusPanel report={report} staff={staff} canEditSeverity={user?.role === 'admin'} onDelete={openDelete} />
          </div>
        </aside>
      </div>

      <DeleteReportDialog
        report={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onStart={() => setLeaving(true)}
        onFail={() => setLeaving(false)}
        onDeleted={() => navigate(listPath, { replace: true })}
      />

      <Modal open={!!lightbox} onClose={() => setLightbox(null)} title={lightbox?.name || t('evidenceImages')} size="xl">
        {lightbox && (
          <div className="space-y-3">
            <img src={lightbox.url} alt={lightbox.name} className="max-h-[65vh] w-full rounded-xl object-contain" />
            <a href={lightbox.url} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1 text-sm">
              <ExternalLink size={14} aria-hidden="true" /> {t('openOriginal')}
            </a>
          </div>
        )}
      </Modal>
    </div>
  );
}
