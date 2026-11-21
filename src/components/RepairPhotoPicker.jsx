import React, { useId } from 'react';
import FileUploader from './FileUploader.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

// Optional "photos of the finished work" field used in the dialogs that complete a report.
export default function RepairPhotoPicker({ photos, onChange }) {
  const { t } = useLanguage();
  const labelId = useId();
  const hintId = useId();
  return (
    <div role="group" aria-labelledby={labelId} aria-describedby={hintId}>
      <p id={labelId} className="field-label">
        {t('repairPhotosLabel')} <span className="font-normal text-muted">({t('optional')})</span>
      </p>
      <p id={hintId} className="field-hint">{t('repairPhotosHint')}</p>
      <div className="mt-2">
        <FileUploader files={photos} onChange={onChange} />
      </div>
    </div>
  );
}
