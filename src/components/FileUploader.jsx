import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2, UploadCloud, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { fade, listItem } from '../lib/transitions';
import { prepareEvidenceImage } from '../lib/imageProcessing';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];

export default function FileUploader({ files, onChange, max = 4, labelledBy }) {
  const { t } = useLanguage();
  const inputRef = useRef(null);
  const hintId = useId();
  const [dragOver, setDragOver] = useState(false);
  const [rejected, setRejected] = useState([]);
  const [preparing, setPreparing] = useState(false);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);
  const remaining = max - files.length;
  const disabled = remaining <= 0 || preparing;

  // Accept what fits and say why anything else was skipped (wrong type, over the limit, or
  // unreadable). There is no size limit on the selected file: every photo is shrunk to at
  // most 1600 px (see prepareEvidenceImage) before it is analyzed or uploaded.
  const handleFiles = async (fileList) => {
    const problems = [];
    const candidates = [];
    Array.from(fileList || []).forEach((file) => {
      if (!ALLOWED_TYPES.includes(file.type)) problems.push(t('fileWrongType', { name: file.name }));
      else if (candidates.length >= remaining) problems.push(t('fileOverLimit', { name: file.name, max }));
      else candidates.push(file);
    });
    setRejected(problems);
    if (!candidates.length) return;

    setPreparing(true);
    const accepted = [];
    // One at a time, so several large photos don't exhaust a phone's memory.
    for (const file of candidates) {
      try {
        const prepared = await prepareEvidenceImage(file);
        accepted.push({ name: prepared.name, url: URL.createObjectURL(prepared), file: prepared });
      } catch (error) {
        console.warn(`Could not process ${file.name}:`, error);
        problems.push(t('fileProcessFailed', { name: file.name }));
      }
    }

    if (!mountedRef.current) {
      accepted.forEach((item) => URL.revokeObjectURL(item.url));
      return;
    }
    setPreparing(false);
    setRejected([...problems]);
    if (accepted.length) onChange([...files, ...accepted]);
  };

  const removeAt = (index) => {
    const target = files[index];
    if (target?.url) URL.revokeObjectURL(target.url);
    setRejected([]);
    onChange(files.filter((_, idx) => idx !== index));
  };

  return (
    <div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => { event.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          if (!disabled) handleFiles(event.dataTransfer.files);
        }}
        aria-labelledby={labelledBy}
        aria-describedby={hintId}
        aria-busy={preparing}
        className={`flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition disabled:cursor-not-allowed disabled:opacity-60 ${
          dragOver ? 'border-brand-500 bg-brand-500/5' : 'border-border hover:border-brand-600'
        }`}
      >
        <span aria-hidden="true" className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-brand-500/15 text-accent">
          {preparing ? <Loader2 size={20} className="animate-spin" /> : <UploadCloud size={20} />}
        </span>
        <span className="font-medium text-ink" aria-live="polite">
          {preparing ? t('preparingPhotos') : remaining > 0 ? t('clickToUpload') : t('photoLimitReached', { max })}
        </span>
        <span id={hintId} className="mt-1 text-sm text-muted">
          {t('imageFormatLimit')} · {t('photosSelected', { count: files.length, max })}
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        className="hidden"
        tabIndex={-1}
        multiple={max > 1}
        onChange={(event) => {
          handleFiles(event.target.files);
          event.target.value = '';
        }}
      />
      {rejected.length > 0 && (
        <ul role="alert" className="mt-2 space-y-1 text-xs font-medium text-danger">
          {rejected.map((message) => <li key={message}>{message}</li>)}
        </ul>
      )}
      <AnimatePresence initial={false}>
        {files.length > 0 && (
          <motion.ul key="thumbnails" {...fade} className="relative mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {files.map((file, index) => (
                <motion.li key={file.url} layout {...listItem} className="relative">
                  <img src={file.url} alt={`${t('evidenceImages')} ${index + 1}/${files.length}`} title={file.name} className="h-20 w-full rounded-xl border border-border object-cover" />
                  <button
                    type="button"
                    aria-label={`${t('removeImage')}: ${index + 1}/${files.length}`}
                    onClick={() => removeAt(index)}
                    className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1.5 text-white shadow transition hover:bg-red-700"
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
