import React from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

const ICONS = {
  success: <CheckCircle2 size={18} className="text-brand-400" />,
  info: <Info size={18} className="text-sky-400" />,
  warning: <AlertTriangle size={18} className="text-amber-400" />,
  error: <AlertTriangle size={18} className="text-red-400" />,
};

export default function Toast({ toast, onClose }) {
  return (
    <div className="flex items-start gap-3 bg-bg-card border border-border rounded-xl p-3 shadow-lg animate-[fadein_.2s_ease-out]">
      <div className="mt-0.5">{ICONS[toast.type] || ICONS.info}</div>
      <div className="flex-1 text-sm">{toast.message}</div>
      <button onClick={onClose} className="text-muted hover:text-white shrink-0">
        <X size={16} />
      </button>
    </div>
  );
}
