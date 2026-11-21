import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { base } from '../lib/transitions';

export default function Collapse({ open, className = '', children, ...props }) {
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion ? { ...base, height: { duration: 0 } } : base;

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="collapse"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={transition}
          style={{ overflow: 'hidden' }}
          {...props}
        >
          <div className={className}>{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
