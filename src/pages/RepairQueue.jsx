import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ClipboardList, Wrench, CheckCircle2, Timer, Camera, Eye, Inbox, SearchX } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import DashboardCard from '../components/DashboardCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import Modal from '../components/Modal.jsx';
import Pagination from '../components/Pagination.jsx';
import EmptyState from '../components/EmptyState.jsx';
import PhotoGrid from '../components/PhotoGrid.jsx';
import RepairPhotoPicker from '../components/RepairPhotoPicker.jsx';
import { TextSearch } from '../components/Filters.jsx';
import { Field } from '../components/Field.jsx';
import { PageLoader } from '../components/Spinner.jsx';
import { reportLocation } from '../components/ReportCard.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import { STATUSES, normalizeStatus } from '../lib/mockData';
import { sortReports } from '../lib/reportFilters';
import { averageResolutionDays } from '../lib/reportStats';
import { listItem } from '../lib/transitions';

const PAGE_SIZE = 8;
// Admins are the FMO staff, and new reports start Under Review, so every report is in the queue.
const TABS = [
  { key: 'active', label: 'tabActive', statuses: ['Under Review', 'In Progress'] },
  { key: 'completed', label: 'tabCompleted', statuses: ['Resolved'] },
  { key: 'all', label: 'tabAll', statuses: STATUSES },
];

export default function RepairQueue() {
  const { reports, updateReport, addComment, addRepairEvidence, isLoading } = useReports();
  const { addToast } = useToast();
  const { t } = useLanguage();

  const [modal, setModal] = useState(null); // { type: 'photos' | 'update' | 'complete', report }
  const [note, setNote] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [photos, setPhotos] = useState([]); // repair photos picked in the Complete dialog
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('active');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const queue = reports;
  const active = queue.filter((report) => report.status !== 'Resolved').length;
  const inProgress = queue.filter((report) => report.status === 'In Progress').length;
  const completed = queue.filter((report) => report.status === 'Resolved').length;
  const avgDays = averageResolutionDays(queue);
  const avgLabel = avgDays == null ? '—' : avgDays < 1 ? t('lessThanOneDay') : t('daysValue', { value: avgDays.toFixed(1) });

  const visible = useMemo(() => {
    const statuses = TABS.find((item) => item.key === tab)?.statuses || STATUSES;
    const search = query.trim().toLowerCase();
    return sortReports(queue.filter((report) => {
      if (!statuses.includes(report.status)) return false;
      if (!search) return true;
      return [report.id, report.title, reportLocation(report, t)].join(' ').toLowerCase().includes(search);
    }), 'severity');
  }, [queue, tab, query, t]);

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const clearPhotos = () => {
    photos.forEach((photo) => URL.revokeObjectURL(photo.url));
    setPhotos([]);
  };

  const openModal = (type, report) => {
    setNote('');
    clearPhotos();
    setNewStatus(normalizeStatus(report.status));
    setModal({ type, report });
  };

  const closeModal = () => {
    clearPhotos();
    setModal(null);
  };

  // Order: status change first (so the reporter is notified), then the note, then any repair photos.
  const save = async (status) => {
    if (saving || !modal) return;
    const { report } = modal;
    setSaving(true);
    try {
      if (status !== report.status && !(await updateReport(report.id, { status }))) return;
      if (note.trim()) await addComment(report.id, null, note.trim());
      const files = modal.type === 'complete' ? photos.map((photo) => photo.file).filter(Boolean) : [];
      const upload = files.length ? await addRepairEvidence(report.id, files) : { errors: [] };
      addToast(
        status === 'Resolved'
          ? t('reportMarkedCompleted').replace('{id}', report.id)
          : t('reportUpdatedToStatus').replace('{id}', report.id).replace('{status}', translateOption(status, t)),
        'success',
      );
      if (upload.errors.length) {
        addToast(t('repairPhotosFailed', { count: upload.errors.length, error: upload.errors[0] }), 'warning');
      }
      closeModal();
    } finally {
      setSaving(false);
    }
  };

  const changeTab = (key) => {
    setTab(key);
    setPage(1);
  };

  const renderQueue = () => {
    if (isLoading && reports.length === 0) return <PageLoader label={t('loadingReports')} />;
    if (queue.length === 0) {
      return <div className="card"><EmptyState icon={Inbox} title={t('queueEmptyTitle')} description={t('queueEmptyBody')} /></div>;
    }
    if (paged.length === 0) {
      return <div className="card"><EmptyState icon={SearchX} title={t('noTasksMatch')} /></div>;
    }
    return (
      <ul className="relative flex flex-col gap-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {paged.map((report) => (
            <motion.li key={report.id} layout="position" {...listItem} className="card flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="min-w-0">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-accent">{report.id}</span>
                  <StatusBadge status={report.status} />
                  <SeverityBadge severity={report.severity} />
                </div>
                <h3 className="font-semibold">
                  <Link to={`/reports/${report.id}`} className="hover:underline">{report.title}</Link>
                </h3>
                <div className="text-sm text-muted">{reportLocation(report, t) || t('notSpecified')}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to={`/reports/${report.id}`} className="btn btn-sm btn-secondary">
                  <Eye size={14} aria-hidden="true" /> {t('view')}
                </Link>
                {(report.images > 0 || report.repairImages > 0) && (
                  <button type="button" onClick={() => openModal('photos', report)} className="btn btn-sm btn-secondary">
                    <Camera size={14} aria-hidden="true" /> {t('reporterPhotos')}
                  </button>
                )}
                <button type="button" onClick={() => openModal('update', report)} className="btn btn-sm btn-primary">
                  {t('updateTask')}
                </button>
                {report.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={() => openModal('complete', report)}
                    className="btn btn-sm border border-emerald-600/50 text-success hover:bg-emerald-500/10"
                  >
                    <CheckCircle2 size={14} aria-hidden="true" /> {t('complete')}
                  </button>
                )}
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    );
  };

  return (
    <div>
      <PageHeader
        eyebrow={t('overview')}
        title={t('repairQueue')}
        subtitle={t('repairQueueAdminSubtitle')}
      />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <DashboardCard label={t('activeTasks')} value={active} icon={<ClipboardList size={18} />} />
        <DashboardCard label={t('inProgress')} value={inProgress} icon={<Wrench size={18} />} iconBg="bg-sky-500/15" iconColor="text-info" />
        <DashboardCard label={t('completed')} value={completed} icon={<CheckCircle2 size={18} />} iconBg="bg-emerald-500/15" iconColor="text-success" />
        <DashboardCard label={t('avgRepairTime')} value={avgLabel} hint={t('avgRepairTimeHint')} icon={<Timer size={18} />} iconBg="bg-amber-500/15" iconColor="text-warning" />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label={t('filterTasks')} className="flex flex-wrap gap-2">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={tab === item.key}
              onClick={() => changeTab(item.key)}
              className={`rounded-full px-3 py-1.5 text-sm transition ${
                tab === item.key ? 'bg-brand-600 text-white' : 'border border-border text-muted hover:bg-bg-soft hover:text-ink'
              }`}
            >
              {t(item.label)}
            </button>
          ))}
        </div>
        <div className="w-full sm:w-72">
          <TextSearch
            value={query}
            onChange={(value) => { setQuery(value); setPage(1); }}
            label={t('searchTasks')}
            placeholder={t('searchTasksPlaceholder')}
          />
        </div>
      </div>

      <h2 className="sr-only">{t('assignedReports')}</h2>
      {renderQueue()}
      <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />

      <Modal open={modal?.type === 'photos'} onClose={closeModal} title={`${t('reporterPhotos')} — ${modal?.report?.id || ''}`}>
        {modal?.type === 'photos' && (
          <div className="space-y-5">
            {modal.report.imageFiles?.length > 0 && (
              <section>
                <h3 className="mb-2 text-sm font-semibold">{t('reporterPhotosHeading')}</h3>
                <PhotoGrid images={modal.report.imageFiles} />
              </section>
            )}
            {modal.report.repairFiles?.length > 0 && (
              <section>
                <h3 className="mb-2 text-sm font-semibold">{t('repairEvidence')}</h3>
                <PhotoGrid images={modal.report.repairFiles} />
              </section>
            )}
            {!modal.report.imageFiles?.length && !modal.report.repairFiles?.length && (
              <p className="text-sm text-muted">{t('noEvidenceImages')}</p>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={modal?.type === 'update'}
        onClose={closeModal}
        title={`${t('updateTitle')} ${modal?.report?.id || ''}`}
        footer={(
          <>
            <button type="button" onClick={closeModal} className="btn btn-secondary">{t('cancel')}</button>
            <button type="button" onClick={() => save(newStatus)} disabled={saving} className="btn btn-primary">
              {saving ? t('saving') : t('saveUpdate')}
            </button>
          </>
        )}
      >
        <div className="space-y-4">
          <Field label={t('taskStatus')}>
            {(props) => (
              <select {...props} value={newStatus} onChange={(event) => setNewStatus(event.target.value)} className="input">
                {STATUSES.map((status) => <option key={status} value={status}>{translateOption(status, t)}</option>)}
              </select>
            )}
          </Field>
          <Field label={<>{t('repairNotes')} <span className="font-normal text-muted">({t('optional')})</span></>} hint={t('noteForReporterHint')}>
            {(props) => (
              <textarea {...props} rows={4} value={note} onChange={(event) => setNote(event.target.value)} placeholder={t('repairWorkPlaceholder')} className="input" />
            )}
          </Field>
        </div>
      </Modal>

      <Modal
        open={modal?.type === 'complete'}
        onClose={closeModal}
        title={t('completeTaskTitle', { id: modal?.report?.id || '' })}
        footer={(
          <>
            <button type="button" onClick={closeModal} className="btn btn-secondary">{t('cancel')}</button>
            <button type="button" onClick={() => save('Resolved')} disabled={saving} className="btn btn-primary">
              {saving ? t('saving') : t('markCompleted')}
            </button>
          </>
        )}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">{t('completeTaskBody', { title: modal?.report?.title || '' })}</p>
          <Field label={<>{t('repairNotes')} <span className="font-normal text-muted">({t('optional')})</span></>}>
            {(props) => (
              <textarea {...props} rows={3} value={note} onChange={(event) => setNote(event.target.value)} placeholder={t('repairWorkPlaceholder')} className="input" />
            )}
          </Field>
          <RepairPhotoPicker photos={photos} onChange={setPhotos} />
        </div>
      </Modal>
    </div>
  );
}
