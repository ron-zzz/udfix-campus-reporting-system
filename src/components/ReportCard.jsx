import React, { forwardRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Building2, Calendar, Eye, Camera, Trash2 } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import SeverityBadge from './SeverityBadge.jsx';
import ReviewBadge, { ReviewReason } from './ReviewBadge.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { isStaff } from '../lib/roles';
import { isPendingReview, isUrgentSevere } from '../lib/review';
import TimeAgo from './TimeAgo.jsx';
import ProgressSteps from './ProgressSteps.jsx';
import { listItem } from '../lib/transitions';

export function reportLocation(report, t) {
  return report.zone
    ? [translateOption(report.zone, t), translateOption(report.floor, t), report.room].filter(Boolean).join(' · ')
    : [report.building, translateOption(report.floor, t), report.room].filter(Boolean).join(' · ');
}

const ReportCard = forwardRef(function ReportCard({ report, actions, onDelete }, ref) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const staff = isStaff(user?.role);
  const [deleting, setDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const location = reportLocation(report, t);
  // Staff see "Needs review" with the reason; the reporter sees a neutral "Being verified".
  const flagged = isPendingReview(report);
  // Unresolved Severe reports that aren't flagged get a red outline (amber wins when both apply).
  const urgent = !flagged && isUrgentSevere(report);
  // A student's delete can't remove photos staff uploaded, so reports with repair evidence stay.
  const canDelete = Boolean(onDelete) && !(report.repairImages > 0);

  return (
    <motion.article
      ref={ref}
      layout="position"
      {...listItem}
      className={`card flex flex-col gap-2 p-5 ${flagged ? 'border-amber-500/60 border-l-4 border-l-amber-500 bg-amber-500/5' : urgent ? 'border-red-500/60 border-l-4 border-l-red-500' : ''}`}
    >
      {/* Title first; the status sits beside it from sm up (in the badge row on phones). */}
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-lg font-semibold leading-snug">
          <Link to={`/reports/${report.id}`} className="rounded [overflow-wrap:anywhere] hover:underline">{report.title}</Link>
        </h3>
        <span className="hidden shrink-0 pt-0.5 sm:block"><StatusBadge status={report.status} /></span>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
        <span className="font-mono text-xs">{report.id}</span>
        {location && (
          <span className="flex items-center gap-1">
            <Building2 size={14} aria-hidden="true" /> {location}
          </span>
        )}
        <span className="flex items-center gap-1">
          <Calendar size={14} aria-hidden="true" /> <TimeAgo value={report.createdAt || report.date} />
        </span>
        {report.images > 0 && (
          <span className="flex items-center gap-1">
            <Camera size={14} aria-hidden="true" /> {report.images}
            <span className="sr-only">{t('photosAttached')}</span>
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="sm:hidden"><StatusBadge status={report.status} /></span>
        <SeverityBadge severity={report.severity} />
        {report.isSample && (
          <span className="rounded-full bg-brand-500/15 px-2 py-0.5 text-xs text-accent">{t('sample')}</span>
        )}
        {flagged && <ReviewBadge audience={staff ? 'staff' : 'student'} />}
        {report.isDuplicate && (
          <span className="rounded-full bg-pink-500/15 px-2 py-0.5 text-xs text-pink-700 dark:text-pink-400">{t('possibleDuplicate')}</span>
        )}
      </div>
      {flagged && staff && <ReviewReason report={report} />}
      {/* Reporters see at a glance how far their report has moved. */}
      {!staff && <ProgressSteps status={report.status} className="mt-1" />}
      {/* mt-auto pins the actions to the card's bottom, so buttons line up across a grid row
          even when one card has an extra line (e.g. a review reason). */}
      <div className="mt-auto flex flex-wrap items-center justify-end gap-2 pt-2">
        {actions}
        {canDelete && !confirmingDelete && (
          <button
            type="button"
            onClick={() => {
              setDeleteError('');
              setConfirmingDelete(true);
            }}
            className="btn btn-sm border border-red-500/40 text-danger hover:bg-red-500/10"
          >
            <Trash2 size={14} aria-hidden="true" /> {t('delete')}
          </button>
        )}
        {canDelete && confirmingDelete && (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <span className="text-xs text-muted">{t('confirmDeleteOpenReport', { id: report.id })}</span>
            <button
              type="button"
              disabled={deleting}
              onClick={async () => {
                setDeleting(true);
                setDeleteError('');
                try {
                  const result = await onDelete(report);
                  if (result?.ok) setConfirmingDelete(false);
                  else setDeleteError(result?.error || t('deleteFailedFallback'));
                } finally {
                  setDeleting(false);
                }
              }}
              className="btn btn-sm btn-danger"
            >
              <Trash2 size={14} aria-hidden="true" /> {deleting ? t('deleting') : t('confirmDelete')}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => {
                setConfirmingDelete(false);
                setDeleteError('');
              }}
              className="btn btn-sm btn-secondary"
            >
              {t('cancel')}
            </button>
          </div>
        )}
        <Link to={`/reports/${report.id}`} className="btn btn-sm btn-primary">
          <Eye size={14} aria-hidden="true" /> {t('viewDetails')}
          <span className="sr-only">: {report.title}</span>
        </Link>
      </div>
      {deleteError && (
        <p role="alert" className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-danger">
          {t('couldNotDeleteReport', { error: deleteError })}
        </p>
      )}
    </motion.article>
  );
});

export default ReportCard;
