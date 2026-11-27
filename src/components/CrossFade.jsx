import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { base } from '../lib/transitions';

// Swaps text in place: the old and new text share one grid cell, so one fades out while the
// other fades in, with no blank frame between them. `id` changes when the content changes.
export default function CrossFade({ id, className = '', children }) {
  return (
    <span className={`grid ${className}`}>
      <AnimatePresence initial={false}>
        <motion.span
          key={id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={base}
          className="[grid-area:1/1]"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
