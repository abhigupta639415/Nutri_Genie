import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const BOWLS = [
  { x: 63, y: 61, r: 30, fill: '#D79B45' },
  { x: 136, y: 75, r: 37, fill: '#3F6B2F' },
  { x: 120, y: 149, r: 31, fill: '#E3A521' },
  { x: 56, y: 131, r: 24, fill: '#C23A70' },
];

// The waiting state: a thali whose bowls keep getting filled, one after the other.
const ThaliLoader = ({ title, children, className = '' }) => {
  const reduceMotion = useReducedMotion();
  return (
    <div className={`text-center ${className}`} role="status">
      <svg viewBox="0 0 200 200" className="w-28 h-28 mx-auto" aria-hidden="true">
        <circle cx="100" cy="100" r="97" fill="#B9C4C0" />
        <circle cx="100" cy="100" r="89" fill="#EDF1F0" stroke="#9FACA7" />
        {BOWLS.map(({ x, y, r, fill }, i) => (
          <g key={x}>
            <circle cx={x} cy={y} r={r} fill="#D3DBD8" stroke="#84918C" />
            <motion.circle
              cx={x}
              cy={y}
              r={r - 4}
              fill={fill}
              initial={{ scale: reduceMotion ? 1 : 0 }}
              animate={reduceMotion ? { opacity: [0.55, 1, 0.55] } : { scale: [0, 1, 1, 0] }}
              transition={{ duration: 2.4, times: reduceMotion ? undefined : [0, 0.14, 0.72, 0.84], delay: i * 0.18, repeat: Infinity, ease: 'easeOut' }}
            />
          </g>
        ))}
      </svg>
      <p className="mt-5 text-xl font-bold text-ink">{title}</p>
      {children && <p className="mt-1 text-base text-ink-soft max-w-[28rem] mx-auto">{children}</p>}
    </div>
  );
};

export default ThaliLoader;
