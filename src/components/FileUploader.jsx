import React, { useRef, useState } from 'react';
import { UploadCloud, X, ImageIcon } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

const MAX_FILE_SIZE_MB = 5;

export default function FileUploader({ files, onChange, max = 4 }) {
  const { t } = useLanguage();
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = (fileList) => {
    const validFiles = Array.from(fileList).filter((file) => {
      const isAllowedType = ['image/jpeg', 'image/jpg', 'image/png'].includes(file.type);
      const isAllowedSize = file.size <= MAX_FILE_SIZE_MB * 1024 * 1024;
      return isAllowedType && isAllowedSize;
    });

    const arr = validFiles
      .slice(0, max - files.length)
      .map((file) => ({ name: file.name, url: URL.createObjectURL(file), file }));

    if (arr.length) onChange([...files, ...arr]);
  };

  return (
    <div>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => { event.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => { event.preventDefault(); setDragOver(false); handleFiles(event.dataTransfer.files); }}
        className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition ${
          dragOver ? 'border-brand-500 bg-brand-500/5' : 'border-border hover:border-brand-600'
        }`}
      >
        <div className="w-10 h-10 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center mb-3">
          <UploadCloud size={20} />
        </div>
        <p className="font-medium">{t('clickToUpload')}</p>
        <p className="text-muted text-sm mt-1">{t('imageFormatLimit')}</p>
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          className="hidden"
          multiple={max > 1}
          onChange={(event) => handleFiles(event.target.files)}
        />
      </div>
      {files.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mt-3">
          {files.map((file, index) => (
            <div key={`${file.name}-${index}`} className="relative group">
              <img src={file.url} alt={file.name} className="w-full h-20 object-cover rounded-xl border border-border" />
              <button
                type="button"
                aria-label={`${t('removeImage')}: ${file.name}`}
                onClick={() => onChange(files.filter((_, idx) => idx !== index))}
                className="absolute -top-2 -right-2 bg-red-500 rounded-full p-1 text-white opacity-0 group-hover:opacity-100 transition"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function EvidenceSwatch({ color, className = '' }) {
  return (
    <div
      className={`rounded-xl border border-border flex items-center justify-center text-muted ${className}`}
      style={{ backgroundColor: color }}
    >
      <ImageIcon size={20} />
    </div>
  );
}
