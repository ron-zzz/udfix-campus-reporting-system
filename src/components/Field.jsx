import React, { useId, useState } from 'react';
import { AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

// Label + control + hint + error, wired together for screen readers.
// `children` is a render function that receives the props the control needs:
//   <Field label="Email" error={errors.email}>{(props) => <Input {...props} type="email" />}</Field>
export function Field({ label, error, hint, required = false, className = '', children }) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  const controlProps = {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    'aria-required': required || undefined,
  };

  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
        {required && <span className="text-danger" aria-hidden="true"> *</span>}
      </label>
      <div className="mt-1">{typeof children === 'function' ? children(controlProps) : children}</div>
      {hint && <p id={hintId} className="field-hint">{hint}</p>}
      {error && <p id={errorId} className="field-error">{error}</p>}
    </div>
  );
}

// Text input with an optional leading icon.
export function Input({ icon: Icon, className = '', ...props }) {
  if (!Icon) return <input {...props} className={`input ${className}`} />;
  return (
    <div className="relative">
      <Icon size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input {...props} className={`input pl-9 ${className}`} />
    </div>
  );
}

// Password input with a show/hide toggle.
export function PasswordInput({ icon: Icon, className = '', ...props }) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      {Icon && <Icon size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />}
      <input {...props} type={visible ? 'text' : 'password'} className={`input pr-11 ${Icon ? 'pl-9' : ''} ${className}`} />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={t('showPassword')}
        aria-pressed={visible}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted transition hover:bg-bg-soft hover:text-ink"
      >
        {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
      </button>
    </div>
  );
}

// Form-level error message (e.g. "Invalid login credentials").
export function FormAlert({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-danger">
      <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
