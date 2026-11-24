import React from 'react';
import { Link } from 'react-router-dom';
import logoUrl from '../assets/logo.png';

// One logo treatment everywhere: the dark green seal always sits on a white tile,
// so it stays visible on the green sidebar/header and in dark mode.
export default function Logo({ to, href, inverted = false, subtitle, size = 'md', label = 'UD-Fix', className = '' }) {
  const small = size === 'sm';
  const content = (
    <>
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center bg-white p-1 shadow-soft ${small ? 'h-9 rounded-lg' : 'h-11 rounded-xl'}`}
      >
        <img src={logoUrl} alt="" width="240" height="151" className="h-full w-auto object-contain" />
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
