import { useEffect, useRef } from 'react';

// Closes a popover (dropdown, menu) on an outside click or the Escape key.
// On Escape, focus returns to the first button inside the container (the trigger).
export default function useDismiss(containerRef, open, onClose) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;

    const handlePointer = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) onCloseRef.current();
    };
    const handleKey = (event) => {
      if (event.key !== 'Escape') return;
      onCloseRef.current();
      containerRef.current?.querySelector('button')?.focus();
    };

    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('touchstart', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('touchstart', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [containerRef, open]);
}
