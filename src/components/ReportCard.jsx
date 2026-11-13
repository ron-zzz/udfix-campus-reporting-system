import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Calendar, Eye, Camera, ShieldAlert, Trash2 } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import SeverityBadge from './SeverityBadge.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';

export default function ReportCard({ report, actions, onDelete }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const location = report.zone
    ? [translateOption(report.zone, t), report.floor, report.room].filter(Boolean).join(' · ')
    : [report.building, report.floor, report.room].filter(Boolean).join(' · ');
  return (
    <div className={`bg-bg-card border rounded-2xl p-5 flex flex-col gap-2 ${report.isAnomaly ? 'border-red-500/60 bg-red-500/5 shadow-[0_0_0_1px_rgba(239,68,68,0.15)]' : 'border-border'}`}>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-brand-400 font-mono">{report.id}</span>
        <StatusBadge status={report.status} />
        <SeverityBadge severity={report.severity} />
        {report.isSample && (
          <span className="px-2 py-0.5 rounded-full bg-brand-500/15 text-brand-400 text-xs">{t('sample')}</span>
        )}
{report.isAnomaly && (
          <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-xs font-semibold flex items-center gap-1">
            <ShieldAlert size={12} /> {t('anomaly')}
          </span>
        )}
        {report.isDuplicate && (
          <span className="px-2 py-0.5 rounded-full bg-pink-500/15 text-pink-400 text-xs">{t('possibleDuplicate')}</span>
        )}
      </div>
      <h3 className="font-semibold text-lg">{report.title}</h3>
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
        <span className="flex items-center gap-1">
          <Building2 size={14} /> {location}
        </span>
        <span className="flex items-center gap-1">
          <Calendar size={14} /> {report.date}
        </span>
        {report.images > 0 && (
          <span className="flex items-center gap-1">
            <Camera size={14} /> {report.images}
          </span>
        )}
      </div>
      <div className="flex items-center justify-end mt-2">
        <div className="flex gap-2">
          {actions}
          {onDelete && !confirmingDelete && (
            <button
              type="button"
              onClick={() => {
                setDeleteError('');
                setConfirmingDelete(true);
              }}
              className="flex items-center gap-1 text-sm border border-red-500/40 text-red-400 hover:bg-red-500/10 px-3 py-1.5 rounded-lg transition"
            >
              <Trash2 size={14} /> {t('delete')}
            </button>
          )}
          {onDelete && confirmingDelete && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <span className="text-xs text-muted">
                {t('confirmDeleteOpenReport').replace('{id}', report.id)}
              </span>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  setDeleteError('');
                  try {
                    const result = await onDelete(report);
                    if (result?.ok) {
                      setConfirmingDelete(false);
                    } else {
                      setDeleteError(result?.error || 'The report could not be deleted. Check that the Supabase delete migration was applied.');
                    }
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="flex items-center gap-1 text-sm bg-red-600 hover:bg-red-500 text-white disabled:opacity-50 px-3 py-1.5 rounded-lg transition"
              >
                <Trash2 size={14} /> {deleting ? t('deleting') : t('confirmDelete')}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setConfirmingDelete(false);
                  setDeleteError('');
                }}
                className="text-sm border border-border text-muted hover:bg-bg-soft disabled:opacity-50 px-3 py-1.5 rounded-lg transition"
              >
                {t('cancel')}
              </button>
            </div>
          )}
          <button
            onClick={() => navigate(`/reports/${report.id}`)}
            className="flex items-center gap-1 text-sm bg-brand-600 hover:bg-brand-500 text-white px-3 py-1.5 rounded-lg transition"
          >
            <Eye size={14} /> {t('viewDetails')}
          </button>
        </div>
      </div>
      {deleteError && (
        <p role="alert" className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
          Could not delete report: {deleteError}
        </p>
      )}
    </div>
  );
}
