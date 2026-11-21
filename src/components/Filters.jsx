import React, { useId } from 'react';
import { Search, ArrowUpDown } from 'lucide-react';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';

export function TextSearch({ value, onChange, placeholder, label }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="sr-only">{label || placeholder}</label>
      <div className="relative">
        <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          id={id}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="input pl-9"
        />
      </div>
    </div>
  );
}

// Filter dropdown with an "All" option; option values stay in English, labels are translated.
export function Select({ label, value, onChange, options }) {
  const { t } = useLanguage();
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs text-muted">{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="input">
        <option value="All">{t('filterAll')}</option>
        {options.map((option) => (
          <option key={option} value={option}>{translateOption(option, t)}</option>
        ))}
      </select>
    </div>
  );
}

export function SortSelect({ value, onChange, options }) {
  const { t } = useLanguage();
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 flex items-center gap-1 text-xs text-muted">
        <ArrowUpDown size={12} aria-hidden="true" /> {t('sortBy')}
      </label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="input">
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}
