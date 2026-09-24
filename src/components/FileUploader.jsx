import React, { useRef, useState } from 'react';
import { UploadCloud, X, ImageIcon } from 'lucide-react';

export default function FileUploader({ files, onChange, max = 4 }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = (fileList) => {
    const arr = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, max - files.length)
      .map((f) => ({ name: f.name, url: URL.createObjectURL(f), file: f }));
    if (arr.length) onChange([...files, ...arr]);
  };

  return (
    <div>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
        className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition ${
          dragOver ? 'border-brand-500 bg-brand-500/5' : 'border-border hover:border-brand-600'
        }`}
      >
        <div className="w-10 h-10 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center mb-3">
          <UploadCloud size={20} />
        </div>
        <p className="font-medium">Click to upload a photo</p>
        <p className="text-muted text-sm mt-1">PNG, JPG up to 10MB</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>
      {files.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mt-3">
          {files.map((f, i) => (
            <div key={i} className="relative group">
              <img src={f.url} alt={f.name} className="w-full h-20 object-cover rounded-xl border border-border" />
              <button
                type="button"
                onClick={() => onChange(files.filter((_, idx) => idx !== i))}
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
