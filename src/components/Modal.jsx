import React, { useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { base, fast } from '../lib/transitions';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const WIDTHS = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-lg', xl: 'max-w-3xl' };

// Dialog with Escape to close, focus trap, focus restore and scroll lock.
export default function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  const { t } = useLanguage();
  const titleId = useId();
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const panel = panelRef.current;
    const previouslyFocused = document.activeElement;
    const firstField = panel?.querySelector('input:not([disabled]), select:not([disabled]), textarea:not([disabled])');
    (firstField || panel)?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const focusable = Array.from(panel.querySelectorAll(FOCUSABLE));
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused instanceof HTMLElement && document.contains(previouslyFocused)) previouslyFocused.focus();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={fast}
          onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 4, transition: fast }}
            transition={base}
            // dvh is the height actually visible, so iOS Safari's toolbar can't cover the footer; vh is the fallback.
            className={`flex max-h-[85vh] w-full ${WIDTHS[size] || WIDTHS.md} flex-col overflow-hidden rounded-2xl border border-border bg-bg-card text-ink shadow-soft focus-visible:outline-none supports-[height:100dvh]:max-h-[85dvh]`}
          >
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
              <button type="button" onClick={onClose} aria-label={t('close')} className="icon-btn h-9 w-9">
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-y-auto p-4">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-border p-4">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
