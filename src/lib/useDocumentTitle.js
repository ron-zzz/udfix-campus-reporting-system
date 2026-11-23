import { useEffect } from 'react';

// The title in index.html, shown on pages that don't name themselves (e.g. the landing page).
const DEFAULT_TITLE = typeof document === 'undefined' ? 'UD-Fix' : document.title;

// Names the browser tab after the page ("Case Management · UD-Fix"), so tabs and history can
// be told apart and screen readers announce the new page. Leaving the page restores the default.
export default function useDocumentTitle(title) {
  useEffect(() => {
    if (typeof title !== 'string' || !title.trim()) return undefined;
    document.title = `${title.trim()} · UD-Fix`;
    return () => { document.title = DEFAULT_TITLE; };
  }, [title]);
}
