import React, { useEffect, useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import Modal from './Modal.jsx';
import { Field, FormAlert } from './Field.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

// Confirmation for an admin's permanent delete. Passing a `report` opens it.
// onStart / onFail let a page show a loader while the report disappears from the list.
export default function DeleteReportDialog({ report, onClose, onStart, onFail, onDeleted }) {
  const { adminDeleteReport } = useReports();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const [reason, setReason] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setReason('');
    setError('');
  }, [report?.id]);

  const confirm = async () => {
    if (!report || deleting) return;
    setDeleting(true);
    setError('');
    onStart?.();
    try {
      const result = await adminDeleteReport(report, reason);
      if (!result.ok) {
        setError(result.error);
        onFail?.();
        return;
      }
      addToast(t('reportDeleted', { id: report.id }), 'success');
      onClose();
      onDeleted?.(report);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      open={Boolean(report)}
      onClose={() => { if (!deleting) onClose(); }}
      title={t('deleteReportTitle', { id: report?.id || '' })}
      footer={(
        <>
          <button type="button" onClick={onClose} disabled={deleting} className="btn btn-secondary">{t('cancel')}</button>
          <button type="button" onClick={confirm} disabled={deleting} className="btn btn-danger">
            <Trash2 size={16} aria-hidden="true" /> {deleting ? t('deleting') : t('deleteReport')}
          </button>
        </>
      )}
    >
      {report && (
        <div className="space-y-4">
          <p className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-danger">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            {t('deleteReportBody', { title: report.title })}
          </p>
          <Field label={<>{t('deleteReasonLabel')} <span className="font-normal text-muted">({t('optional')})</span></>} hint={t('deleteReasonHint')}>
            {(props) => (
              <textarea
                {...props}
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder={t('deleteReasonPlaceholder')}
                className="input"
              />
            )}
          </Field>
          <FormAlert>{error}</FormAlert>
        </div>
      )}
    </Modal>
  );
}
