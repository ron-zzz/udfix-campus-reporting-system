import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

// One logo treatment everywhere: a white tile on dark green surfaces (inverted), a dark green tile elsewhere.
export default function Logo({ to, href, inverted = false, subtitle, size = 'md', label = 'UD-Fix', className = '' }) {
  const small = size === 'sm';
  const content = (
    <>
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center shadow-soft ${small ? 'h-8 w-8 rounded-lg' : 'h-10 w-10 rounded-xl'} ${
          inverted ? 'bg-white text-brand-800' : 'bg-brand-800 text-white'
        }`}
      >
        <ShieldCheck size={small ? 16 : 20} />
      </span>
      <span className="leading-tight">
        <span className={`block font-bold tracking-tight ${small ? 'text-base' : 'text-lg'}`}>UD-Fix</span>
        {subtitle && (
          <span className={`block text-[11px] uppercase tracking-[0.14em] ${inverted ? 'text-brand-100 dark:text-brand-400' : 'text-muted'}`}>
            {subtitle}
          </span>
        )}
      </span>
    </>
  );
  const classes = `inline-flex items-center gap-3 rounded-xl ${className}`;

  if (to) return <Link to={to} aria-label={label} className={classes}>{content}</Link>;
  if (href) return <a href={href} aria-label={label} className={classes}>{content}</a>;
  return <div className={classes}>{content}</div>;
}
