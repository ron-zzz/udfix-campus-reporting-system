import React from 'react';
import { Loader2 } from 'lucide-react';

export function Spinner({ size = 18, className = '' }) {
  return <Loader2 size={size} aria-hidden="true" className={`animate-spin ${className}`} />;
}

// Loading state for a page or a whole screen.
export function PageLoader({ label, fullScreen = false }) {
  return (
    <div
      role="status"
      className={`flex flex-col items-center justify-center gap-3 text-sm text-muted ${fullScreen ? 'min-h-screen bg-bg' : 'py-20'}`}
    >
      <Spinner size={26} className="text-accent" />
      <span>{label}</span>
    </div>
  );
}
