export const EASE = [0.22, 1, 0.36, 1];

export const fast = { duration: 0.15, ease: EASE };
export const base = { duration: 0.22, ease: EASE };
export const slow = { duration: 0.32, ease: EASE };
export const spring = { type: 'spring', bounce: 0, visualDuration: 0.3 };

export const fade = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: fast,
};

// Page entrance: fades up into place. MotionConfig (main.jsx) drops the rise for reduced motion.
export const pageEnter = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: slow,
};

export const listItem = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, scale: 0.97, transition: fast },
  transition: spring,
};
