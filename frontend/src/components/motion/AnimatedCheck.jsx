import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { easeOut } from './tokens';

// A tick that draws itself when `checked` turns true. It appears already drawn on first render.
const AnimatedCheck = ({ checked, size = 16, strokeWidth = 3, className = '' }) => {
  const reduceMotion = useReducedMotion();
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" className={className} aria-hidden="true">
      <motion.path
        d="M5 12.5 L10 17.5 L19 7"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={false}
        animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { pathLength: { duration: 0.32, ease: easeOut }, opacity: { duration: 0.05, delay: checked ? 0 : 0.2 } }
        }
      />
    </svg>
  );
};

export default AnimatedCheck;
