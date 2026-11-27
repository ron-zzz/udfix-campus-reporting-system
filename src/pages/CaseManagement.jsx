import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, SearchX, Timer, Trash2, Wrench } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import PhotoGrid from '../components/PhotoGrid.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import ReportFilters from '../components/ReportFilters.jsx';
import Pagination from '../components/Pagination.jsx';
import Modal from '../components/Modal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import RepairPhotoPicker from '../components/RepairPhotoPicker.jsx';
import DeleteReportDialog from '../components/DeleteReportDialog.jsx';
import ReviewBadge, { ReviewReason } from '../components/ReviewBadge.jsx';
import { Field } from '../components/Field.jsx';
import { TableSkeleton } from '../components/Skeleton.jsx';
import TimeAgo from '../components/TimeAgo.jsx';
import { reportLocation } from '../components/ReportCard.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import { STATUSES, SEVERITIES, normalizeSeverity, normalizeStatus } from '../lib/mockData';
import { REPORT_VIEWS, applyReportFilters, useReportFilters } from '../lib/reportFilters';
import { averageResolutionDays } from '../lib/reportStats';
import { canAdminDelete } from '../lib/roles';
import { isPendingReview, isUrgentSevere } from '../lib/review';

const PAGE_SIZE = 10;
const VIEW_LABELS = { active: 'tabActive', completed: 'tabCompleted', all: 'tabAll' };

// Link to this page with the given tab or filters, e.g. casesLink({ view: 'completed' }).
function casesLink(params = {}) {
  const search = new URLSearchParams(params).toString();
  return search ? `/admin/cases?${search}` : '/admin/cases';
}

// The single admin work page (it absorbed the old Repair Queue): opens on unresolved reports,
// Severe first, with repair numbers, tabs, filters, and the manage / resolve / photo / delete actions.
export default function CaseManagement() {
  const { reports, updateReport, addComment, addRepairEvidence, isLoading } = useReports();
  const { user } = useAuth();
  const [deletingReport, setDeletingReport] = useState(null);
  const { addToast } = useToast();
  const { t } = useLanguage();
  const { filters, page, setFilter, setPage, clearFilters, hasActiveFilters } = useReportFilters({
    defaultView: 'active',
    defaultSort: 'severity',
  });
  const [viewingPhotos, setViewingPhotos] = useState(null);

  // Summary numbers over every report: the tab counts and the line beside the tabs.
  const firstLoad = isLoading && reports.length === 0;
  const activeCount = reports.filter((report) => normalizeStatus(report.status) !== 'Resolved').length;
  const inProgressCount = reports.filter((report) => normalizeStatus(report.status) === 'In Progress').length;
  const completedCount = reports.length - activeCount;
  const viewCounts = { active: activeCount, completed: completedCount, all: reports.length };
  const avgDays = averageResolutionDays(reports);
  const avgLabel = avgDays == null ? '—' : avgDays < 1 ? t('lessThanOneDay') : t('daysValue', { value: avgDays.toFixed(1) });
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({ status: 'Under Review', severity: 'Mild', note: '' });
  const [resolving, setResolving] = useState(null);
  const [resolveNote, setResolveNote] = useState('');
  const [resolvePhotos, setResolvePhotos] = useState([]);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => applyReportFilters(reports, filters, t), [reports, filters, t]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const openEdit = (report) => {
    setDraft({ status: normalizeStatus(report.status), severity: normalizeSeverity(report.severity), note: '' });
    setEditing(report);
  };

  const clearResolvePhotos = () => {
    resolvePhotos.forEach((photo) => URL.revokeObjectURL(photo.url));
    setResolvePhotos([]);
  };

  const openResolve = (report) => {
    setResolveNote('');
    clearResolvePhotos();
    setResolving(report);
  };

  const closeResolve = () => {
    clearResolvePhotos();
    setResolving(null);
  };

  // Saves only what changed; a note is posted as a comment the reporter can read.
  const save = async () => {
    if (saving || !editing) return;
    const changes = {};
    if (draft.status !== normalizeStatus(editing.status)) changes.status = draft.status;
    if (draft.severity !== normalizeSeverity(editing.severity)) changes.severity = draft.severity;
    const note = draft.note.trim();
    if (!Object.keys(changes).length && !note) {
      setEditing(null);
      return;
    }
    setSaving(true);
    try {
      if (Object.keys(changes).length && !(await updateReport(editing.id, changes))) return;
      if (note && !(await addComment(editing.id, null, note))) return;
      addToast(t('caseUpdated', { id: editing.id }), 'success');
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const confirmResolve = async () => {
    if (saving || !resolving) return;
    setSaving(true);
    try {
      if (!(await updateReport(resolving.id, { status: 'Resolved' }))) return;
      const note = resolveNote.trim();
      // A failed note keeps the dialog open with the note, and skips the success toast.
      if (note && !(await addComment(resolving.id, null, note))) return;
      const files = resolvePhotos.map((photo) => photo.file).filter(Boolean);
      const upload = files.length ? await addRepairEvidence(resolving.id, files) : { errors: [] };
      addToast(t('caseResolved', { id: resolving.id }), 'success');
      if (upload.errors.length) {
        addToast(t('repairPhotosFailed', { count: upload.errors.length, error: upload.errors[0] }), 'warning');
      }
      closeResolve();
    } finally {
      setSaving(false);
    }
  };

  const renderReporter = (report) => (
    <span className="block text-xs text-muted">
      {report.anonymous ? t('anonymous') : report.reporter}
      {!report.anonymous && report.reporterAffiliation && ` · ${translateOption(report.reporterAffiliation, t)}`}
    </span>
  );

  const renderDuplicateBadge = (report) => report.isDuplicate && (
    <span className="rounded-md border border-control/60 px-2 py-0.5 text-xs text-muted">{t('possibleDuplicate')}</span>
  );

  // Same buttons in the table and in the phone cards. In the table they stay on one line, with
  // Delete as an icon button (named for screen readers and on hover) to save width.
  const renderActions = (report, { className = 'justify-end', compact = false } = {}) => (
    <div className={`flex gap-2 ${compact ? 'flex-nowrap' : 'flex-wrap'} ${className}`}>
      <button type="button" onClick={() => openEdit(report)} className="btn btn-sm btn-secondary">
        {t('manage')}<span className="sr-only"> {report.id}</span>
      </button>
      {report.status !== 'Resolved' && (
        <button type="button" onClick={() => openResolve(report)} className="btn btn-sm btn-primary">
          {t('resolve')}<span className="sr-only"> {report.id}</span>
        </button>
      )}
      {(report.images > 0 || report.repairImages > 0) && (
        <button
          type="button"
          onClick={() => setViewingPhotos(report)}
          title={compact ? t('reporterPhotos') : undefined}
          className={`btn btn-sm btn-secondary ${compact ? 'px-2' : ''}`}
        >
          <Camera size={14} aria-hidden="true" />
          <span className={compact ? 'sr-only' : ''}>{t('reporterPhotos')}</span>
          <span className="sr-only"> {report.id}</span>
        </button>
      )}
      {canAdminDelete(user, report) && (
        <button
          type="button"
          onClick={() => setDeletingReport(report)}
          title={compact ? t('delete') : undefined}
          className={`btn btn-sm border border-danger/40 text-danger hover:bg-danger/10 ${compact ? 'px-2' : ''}`}
        >
          <Trash2 size={14} aria-hidden="true" />
          <span className={compact ? 'sr-only' : ''}>{t('delete')}</span>
          <span className="sr-only"> {report.id}</span>
        </button>
      )}
    </div>
  );

  // Phones and tablets: one card per report (two per row on tablets), so nothing scrolls sideways.
  const renderCards = () => (
    <ul className="grid gap-3 md:grid-cols-2 lg:hidden">
      {paged.map((report) => {
        const pending = isPendingReview(report);
        const urgent = !pending && isUrgentSevere(report);
        return (
          <li
            key={report.id}
            className={`card p-4 ${pending ? 'attention' : urgent ? 'border-danger/60 border-l-4 border-l-danger' : ''}`}
          >
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="report-no text-accent">{report.id}</span>
              <StatusBadge status={report.status} />
              <SeverityBadge severity={report.severity} />
              {pending && <ReviewBadge />}
              {renderDuplicateBadge(report)}
            </div>
            <Link to={`/reports/${report.id}`} className="mt-2 block font-medium text-ink hover:underline">{report.title}</Link>
            {renderReporter(report)}
            <p className="mt-0.5 text-xs text-muted">
              {reportLocation(report, t) || '—'} · <TimeAgo value={report.createdAt || report.date} />
            </p>
            {pending && <ReviewReason report={report} className="mt-1" />}
            {renderActions(report, { className: 'mt-3 justify-start' })}
          </li>
        );
      })}
    </ul>
  );

  const renderTable = () => {
    if (isLoading && reports.length === 0) return <TableSkeleton rows={6} label={t('loadingReports')} />;
    if (paged.length === 0) {
      return (
        <div className="card">
          <EmptyState
            icon={SearchX}
            title={reports.length === 0 ? t('noReportsAtAll') : t('noReportsMatch')}
            action={hasActiveFilters && <button type="button" onClick={clearFilters} className="btn btn-secondary">{t('clearFilters')}</button>}
          />
        </div>
      );
    }
    return (
      <>
      {renderCards()}
      {/* Laptops and up. Five columns (six on wide screens) fit beside the sidebar without scrolling. */}
      <div className="card hidden overflow-x-auto lg:block">
        <table className="w-full text-sm">
          <caption className="sr-only">{t('caseTableCaption')}</caption>
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th scope="col" className="p-4 font-medium">{t('report')}</th>
              <th scope="col" className="hidden p-4 font-medium xl:table-cell">{t('categoryAndLocation')}</th>
              <th scope="col" className="whitespace-nowrap p-4 font-medium">{t('severity')}</th>
              <th scope="col" className="whitespace-nowrap p-4 font-medium">{t('status')}</th>
              {/* Left-aligned and as narrow as its buttons, so the heading sits over a straight column of
                  Manage buttons; the optional Photos and Delete buttons come last. */}
              <th scope="col" className="w-px whitespace-nowrap p-4 text-left font-medium">{t('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((report) => {
              const pending = isPendingReview(report);
              const urgent = !pending && isUrgentSevere(report);
              return (
              // The red outline sits inside the row (negative offset) so neighbouring rows and the
              // card's rounded corners don't clip it.
              <tr
                key={report.id}
                className={`border-b border-border last:border-0 hover:bg-bg-soft/40 ${pending ? 'bg-signal/5' : ''} ${urgent ? 'outline outline-1 -outline-offset-1 outline-danger/60' : ''}`}
              >
                <td className={`p-4 ${pending ? 'border-l-4 border-l-signal' : urgent ? 'border-l-4 border-l-danger' : ''}`}>
                  <Link to={`/reports/${report.id}`} className="group block">
                    <span className="report-no block text-sm text-accent">{report.id}</span>
                    <span className="block font-medium text-ink group-hover:underline">{report.title}</span>
                  </Link>
                  <span className="block text-xs text-muted">
                    {report.anonymous ? t('anonymous') : report.reporter}
                    {!report.anonymous && report.reporterAffiliation && ` · ${translateOption(report.reporterAffiliation, t)}`}
                    {' · '}<TimeAgo value={report.createdAt || report.date} />
                  </span>
                  {/* Category and location sit here when their own column is hidden (below xl). */}
                  <span className="block text-xs text-muted xl:hidden">
                    {translateOption(report.category, t)} · {reportLocation(report, t) || '—'}
                  </span>
                  {(pending || report.isDuplicate) && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {pending && <ReviewBadge />}
                      {renderDuplicateBadge(report)}
                    </div>
                  )}
                  {pending && <ReviewReason report={report} lines={2} className="mt-1 max-w-md" />}
                </td>
                <td className="hidden p-4 xl:table-cell">
                  <span className="block text-ink">{translateOption(report.category, t)}</span>
                  <span className="block text-xs text-muted">{reportLocation(report, t) || '—'}</span>
                </td>
                <td className="whitespace-nowrap p-4"><SeverityBadge severity={report.severity} /></td>
                <td className="whitespace-nowrap p-4"><StatusBadge status={report.status} /></td>
                <td className="w-px whitespace-nowrap p-4">{renderActions(report, { compact: true, className: 'justify-start' })}</td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      </>
    );
  };

  return (
    <div>
      <PageHeader title={t('caseManagement')} subtitle={t('caseManagementSubtitle')} />

      {/* Tabs by progress, each with its count; the filters below narrow down the chosen tab.
          The summary on the right replaces the stat tiles that repeated these counts. */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div role="group" aria-label={t('filterTasks')} className="flex flex-wrap gap-2">
          {REPORT_VIEWS.map((view) => {
            const selected = filters.view === view;
            return (
              <button
                key={view}
                type="button"
                aria-pressed={selected}
                onClick={() => setFilter('view', view)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition ${
                  selected ? 'bg-brand-600 text-white' : 'border border-border text-muted hover:bg-bg-soft hover:text-ink'
                }`}
              >
                {t(VIEW_LABELS[view])}
                {!firstLoad && (
                  <span className={`min-w-[1.5rem] rounded-full px-1.5 text-center text-xs font-semibold tabular-nums leading-5 ${selected ? 'bg-white/20' : 'bg-bg-soft text-ink'}`}>
                    {viewCounts[view]}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {!firstLoad && (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <Link to={casesLink({ status: 'In Progress' })} className="inline-flex items-center gap-1.5 hover:text-ink hover:underline">
              <Wrench size={14} aria-hidden="true" className="text-info" />
              {t('inProgress')}: <span className="font-semibold tabular-nums text-ink">{inProgressCount}</span>
            </Link>
            <span className="inline-flex items-center gap-1.5" title={t('avgRepairTimeHint')}>
              <Timer size={14} aria-hidden="true" className="text-warning" />
              {t('avgRepairTime')}: <span className="font-semibold tabular-nums text-ink">{avgLabel}</span>
            </span>
          </p>
        )}
      </div>

      <ReportFilters
        filters={filters}
        onChange={setFilter}
        onClear={clearFilters}
        hasActiveFilters={hasActiveFilters}
        resultCount={filtered.length}
        showReviewToggle
      />

      {renderTable()}

      <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />

      <DeleteReportDialog report={deletingReport} onClose={() => setDeletingReport(null)} />

      <Modal
        open={!!viewingPhotos}
        onClose={() => setViewingPhotos(null)}
        title={`${t('reporterPhotos')} — ${viewingPhotos?.id || ''}`}
      >
        {viewingPhotos && (
          <div className="space-y-5">
            {viewingPhotos.imageFiles?.length > 0 && (
              <section>
                <h3 className="mb-2 text-sm font-semibold">{t('reporterPhotosHeading')}</h3>
                <PhotoGrid images={viewingPhotos.imageFiles} />
              </section>
            )}
            {viewingPhotos.repairFiles?.length > 0 && (
              <section>
                <h3 className="mb-2 text-sm font-semibold">{t('repairEvidence')}</h3>
                <PhotoGrid images={viewingPhotos.repairFiles} />
              </section>
            )}
            {!viewingPhotos.imageFiles?.length && !viewingPhotos.repairFiles?.length && (
              <p className="text-sm text-muted">{t('noEvidenceImages')}</p>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={t('manageCase', { id: editing?.id || '' })}
        footer={(
          <>
            <button type="button" onClick={() => setEditing(null)} className="btn btn-secondary">{t('cancel')}</button>
            <button type="button" onClick={save} disabled={saving} className="btn btn-primary">{saving ? t('saving') : t('saveChanges')}</button>
          </>
        )}
      >
        {editing && (
          <div className="space-y-4">
            <p className="text-sm font-medium">{editing.title}</p>
            <Field label={t('status')}>
              {(props) => (
                <select {...props} value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })} className="input">
                  {STATUSES.map((status) => <option key={status} value={status}>{translateOption(status, t)}</option>)}
                </select>
              )}
            </Field>
            <Field label={t('severity')}>
              {(props) => (
                <select {...props} value={draft.severity} onChange={(event) => setDraft({ ...draft, severity: event.target.value })} className="input">
                  {SEVERITIES.map((severity) => <option key={severity} value={severity}>{translateOption(severity, t)}</option>)}
                </select>
              )}
            </Field>
            <Field label={<>{t('noteForReporter')} <span className="font-normal text-muted">({t('optional')})</span></>} hint={t('noteForReporterHint')}>
              {(props) => (
                <textarea {...props} rows={3} value={draft.note} onChange={(event) => setDraft({ ...draft, note: event.target.value })} className="input" />
              )}
            </Field>
          </div>
        )}
      </Modal>

      <Modal
        open={!!resolving}
        onClose={closeResolve}
        title={t('resolveCaseTitle', { id: resolving?.id || '' })}
        footer={(
          <>
            <button type="button" onClick={closeResolve} className="btn btn-secondary">{t('cancel')}</button>
            <button type="button" onClick={confirmResolve} disabled={saving} className="btn btn-primary">{saving ? t('saving') : t('markResolved')}</button>
          </>
        )}
      >
        {resolving && (
          <div className="space-y-4">
            <p className="text-sm text-muted">{t('resolveCaseBody', { title: resolving.title })}</p>
            <Field label={<>{t('resolutionNote')} <span className="font-normal text-muted">({t('optional')})</span></>}>
              {(props) => (
                <textarea
                  {...props}
                  rows={3}
                  value={resolveNote}
                  onChange={(event) => setResolveNote(event.target.value)}
                  placeholder={t('resolutionNotePlaceholder')}
                  className="input"
                />
              )}
            </Field>
            <RepairPhotoPicker photos={resolvePhotos} onChange={setResolvePhotos} />
          </div>
        )}
      </Modal>
    </div>
  );
}
