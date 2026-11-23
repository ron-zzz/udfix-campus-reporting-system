import React from 'react';
import useDocumentTitle from '../lib/useDocumentTitle';
// Campus photo for the `banner` header (960 px for phones, 1920 px for laptops).
import bannerSmall from '../assets/campus-hero-960.jpg';
import bannerLarge from '../assets/campus-hero-1920.jpg';

// `documentTitle` names the browser tab when the visible title is personal or long
// (e.g. "Welcome back, Juan" → "Dashboard").
// `banner` shows the header as a short campus-photo band with white text. It's only used on
// the two dashboard home pages; work pages (lists, tables) keep the plain header so their
// content starts near the top.
export default function PageHeader({ title, subtitle, action, eyebrow, documentTitle, banner = false }) {
  useDocumentTitle(documentTitle ?? title);

  if (banner) {
    return (
      <div className="surface-dark relative isolate mb-6 flex min-h-[9rem] flex-wrap items-end justify-between gap-4 overflow-hidden rounded-2xl p-5 shadow-soft sm:min-h-[10rem] sm:p-7">
        {/* The same dark tint in light and dark mode, so the text on it is always white. */}
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          <img
            src={bannerLarge}
            srcSet={`${bannerSmall} 960w, ${bannerLarge} 1920w`}
            sizes="(min-width: 1024px) 75vw, 100vw"
            alt=""
            decoding="async"
            className="h-full w-full object-cover saturate-[.8]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/80 via-zinc-950/55 to-zinc-950/15" />
        </div>
        <div className="min-w-0">
          {eyebrow && <p className="muted-label mb-2 text-white/75">{eyebrow}</p>}
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 max-w-2xl text-sm text-white/85">{subtitle}</p>}
        </div>
        {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
      </div>
    );
  }

  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="muted-label mb-2">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}
