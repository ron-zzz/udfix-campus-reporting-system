import React, { useId, useRef, useState } from 'react';
import { UploadCloud, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

const MAX_FILE_SIZE_MB = 5;
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];

export default function FileUploader({ files, onChange, max = 4, labelledBy }) {
  const { t } = useLanguage();
  const inputRef = useRef(null);
  const hintId = useId();
  const [dragOver, setDragOver] = useState(false);
  const [rejected, setRejected] = useState([]);
  const remaining = max - files.length;

  // Accept what fits and say why anything else was skipped (wrong type, too large, over the limit).
  const handleFiles = (fileList) => {
    const problems = [];
    const accepted = [];
    Array.from(fileList || []).forEach((file) => {
      if (!ALLOWED_TYPES.includes(file.type)) problems.push(t('fileWrongType', { name: file.name }));
      else if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) problems.push(t('fileTooLarge', { name: file.name, size: MAX_FILE_SIZE_MB }));
      else if (accepted.length >= remaining) problems.push(t('fileOverLimit', { name: file.name, max }));
      else accepted.push({ name: file.name, url: URL.createObjectURL(file), file });
    });
    setRejected(problems);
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
        disabled={remaining <= 0}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => { event.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          if (remaining > 0) handleFiles(event.dataTransfer.files);
        }}
        aria-labelledby={labelledBy}
        aria-describedby={hintId}
        className={`flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition disabled:cursor-not-allowed disabled:opacity-60 ${
          dragOver ? 'border-brand-500 bg-brand-500/5' : 'border-border hover:border-brand-600'
        }`}
      >
        <span aria-hidden="true" className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-brand-500/15 text-accent">
          <UploadCloud size={20} />
        </span>
        <span className="font-medium text-ink">{remaining > 0 ? t('clickToUpload') : t('photoLimitReached', { max })}</span>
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
      {files.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`} className="relative">
              <img src={file.url} alt={file.name} className="h-20 w-full rounded-xl border border-border object-cover" />
              <button
                type="button"
                aria-label={`${t('removeImage')}: ${file.name}`}
                onClick={() => removeAt(index)}
                className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1.5 text-white shadow transition hover:bg-red-700"
              >
                <X size={12} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
