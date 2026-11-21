import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SearchX, ShieldAlert, Trash2 } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import ReportFilters from '../components/ReportFilters.jsx';
import Pagination from '../components/Pagination.jsx';
import Modal from '../components/Modal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import RepairPhotoPicker from '../components/RepairPhotoPicker.jsx';
import DeleteReportDialog from '../components/DeleteReportDialog.jsx';
import { Field } from '../components/Field.jsx';
import { PageLoader } from '../components/Spinner.jsx';
import { reportLocation } from '../components/ReportCard.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import { STATUSES, SEVERITIES, normalizeSeverity, normalizeStatus } from '../lib/mockData';
import { applyReportFilters, useReportFilters } from '../lib/reportFilters';
import { formatDate } from '../lib/format';
import { canAdminDelete } from '../lib/roles';

const PAGE_SIZE = 10;

export default function CaseManagement() {
  const { reports, updateReport, addComment, addRepairEvidence, isLoading } = useReports();
  const { user } = useAuth();
  const [deletingReport, setDeletingReport] = useState(null);
  const { addToast } = useToast();
  const { t, lang } = useLanguage();
  const { filters, page, setFilter, setPage, clearFilters, hasActiveFilters } = useReportFilters();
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
      if (note) await addComment(resolving.id, null, note);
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

  const renderTable = () => {
    if (isLoading && reports.length === 0) return <PageLoader label={t('loadingReports')} />;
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
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <caption className="sr-only">{t('caseTableCaption')}</caption>
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th scope="col" className="p-4 font-medium">{t('report')}</th>
              <th scope="col" className="hidden p-4 font-medium md:table-cell">{t('category')}</th>
              <th scope="col" className="hidden p-4 font-medium lg:table-cell">{t('location')}</th>
              <th scope="col" className="hidden p-4 font-medium sm:table-cell">{t('dateSubmitted')}</th>
              <th scope="col" className="p-4 font-medium">{t('severity')}</th>
              <th scope="col" className="p-4 font-medium">{t('status')}</th>
              <th scope="col" className="p-4 text-right font-medium">{t('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((report) => (
              <tr key={report.id} className={`border-b border-border last:border-0 hover:bg-bg-soft/40 ${report.needsReview ? 'bg-amber-500/5' : ''}`}>
                <td className="max-w-xs p-4">
                  <Link to={`/reports/${report.id}`} className="group block">
                    <span className="block font-mono text-xs text-accent">{report.id}</span>
                    <span className="block font-medium text-ink group-hover:underline">{report.title}</span>
                  </Link>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {report.needsReview && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-warning">
                        <ShieldAlert size={12} aria-hidden="true" /> {t('needsReview')}
                      </span>
                    )}
                    {report.isDuplicate && (
                      <span className="rounded-full bg-pink-500/15 px-2 py-0.5 text-xs text-pink-700 dark:text-pink-400">{t('possibleDuplicate')}</span>
                    )}
                  </div>
                </td>
                <td className="hidden p-4 text-muted md:table-cell">{translateOption(report.category, t)}</td>
                <td className="hidden p-4 text-muted lg:table-cell">{reportLocation(report, t) || '—'}</td>
                <td className="hidden whitespace-nowrap p-4 text-muted sm:table-cell">{formatDate(report.date, lang)}</td>
                <td className="p-4"><SeverityBadge severity={report.severity} /></td>
                <td className="p-4"><StatusBadge status={report.status} /></td>
                <td className="p-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => openEdit(report)} className="btn btn-sm btn-secondary">
                      {t('manage')}<span className="sr-only"> {report.id}</span>
                    </button>
                    {report.status !== 'Resolved' && (
                      <button type="button" onClick={() => openResolve(report)} className="btn btn-sm btn-primary">
                        {t('resolve')}<span className="sr-only"> {report.id}</span>
                      </button>
                    )}
                    {canAdminDelete(user, report) && (
                      <button
                        type="button"
                        onClick={() => setDeletingReport(report)}
                        className="btn btn-sm border border-red-500/40 text-danger hover:bg-red-500/10"
                      >
                        <Trash2 size={14} aria-hidden="true" /> {t('delete')}<span className="sr-only"> {report.id}</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div>
      <PageHeader title={t('caseManagement')} subtitle={t('caseManagementSubtitle')} />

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
