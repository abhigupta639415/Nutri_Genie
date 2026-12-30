import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { easeOut, duration } from './tokens';

// `value` is a percentage from 0 to 100.
const ProgressBar = ({ value = 0, label, className = 'h-2', trackClassName = 'bg-muted', barClassName = 'bg-accent' }) => {
  const reduceMotion = useReducedMotion();
  const percent = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`w-full rounded-full overflow-hidden ${trackClassName} ${className}`}
    >
      <motion.div
        className={`h-full rounded-full ${barClassName}`}
        initial={{ width: 0 }}
        animate={{ width: `${percent}%` }}
        transition={{ duration: reduceMotion ? 0 : duration.slow, ease: easeOut }}
      />
    </div>
  );
};

export default ProgressBar;
