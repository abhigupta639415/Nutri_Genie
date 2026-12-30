import React, { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'framer-motion';
import { easeOut } from '../motion/tokens';

// Counts from the number shown before to the new one. Screen readers get the final number only.
export const AnimatedCounter = ({ value = 0, duration = 0.9, decimals = 0, prefix = '', suffix = '', className = '' }) => {
  const target = Number(value) || 0;
  const reduceMotion = useReducedMotion();
  const visibleRef = useRef(null);
  const shownRef = useRef(0);

  const format = (number) =>
    `${prefix}${number.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
  const formatRef = useRef(format);
  formatRef.current = format;

  useEffect(() => {
    const show = (number) => {
      shownRef.current = number;
      if (visibleRef.current) visibleRef.current.textContent = formatRef.current(number);
    };
    if (reduceMotion || shownRef.current === target) {
      show(target);
      return undefined;
    }
    const controls = animate(shownRef.current, target, { duration, ease: easeOut, onUpdate: show });
    return () => controls.stop();
  }, [target, duration, reduceMotion, decimals, prefix, suffix]);

  return (
    <span className={`tabular-nums ${className}`}>
      <span ref={visibleRef} aria-hidden="true" />
      <span className="sr-only">{format(target)}</span>
    </span>
  );
};

export default AnimatedCounter;
