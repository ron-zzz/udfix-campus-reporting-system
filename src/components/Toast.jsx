import React from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

const TONES = {
  success: { Icon: CheckCircle2, icon: 'text-success', edge: 'border-l-emerald-500' },
  info: { Icon: Info, icon: 'text-info', edge: 'border-l-sky-500' },
  warning: { Icon: AlertTriangle, icon: 'text-warning', edge: 'border-l-amber-500' },
  error: { Icon: XCircle, icon: 'text-danger', edge: 'border-l-red-500' },
};

export default function Toast({ toast, onClose }) {
  const { t } = useLanguage();
  const tone = TONES[toast.type] || TONES.info;
  const { Icon } = tone;

  return (
    <div
      role={toast.type === 'error' ? 'alert' : undefined}
      className={`pointer-events-auto flex items-start gap-3 rounded-xl border border-l-4 border-border ${tone.edge} bg-bg-card p-3 text-ink shadow-soft animate-scale-in`}
    >
      <Icon size={18} aria-hidden="true" className={`mt-0.5 shrink-0 ${tone.icon}`} />
      <p className="min-w-0 flex-1 break-words text-sm">{toast.message}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label={t('dismissNotification')}
        className="-m-1 shrink-0 rounded-lg p-1 text-muted transition hover:bg-bg-soft hover:text-ink"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
