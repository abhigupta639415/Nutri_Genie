import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

// Coriander and turmeric thrown outward once, for finishing a whole day.
// Render it inside a `relative` element. `startedAt` is the time (Date.now()) of the action it celebrates;
// an old time shows nothing, so coming back to a finished day does not play it again.
const COLORS = ['#F5BE2E', '#4E8B3A', '#7DAA55', '#C23A70', '#F5BE2E', '#2B8355'];

const PIECES = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2 + (i % 3) * 0.2;
  const distance = 38 + ((i * 29) % 34);
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    rotate: (i * 67) % 360,
    isLeaf: i % 2 === 0,
    color: COLORS[i % COLORS.length],
  };
});

const LIFETIME_MS = 1200;

const Sprinkle = ({ startedAt }) => {
  const reduceMotion = useReducedMotion();
  if (!startedAt || reduceMotion || Date.now() - startedAt > LIFETIME_MS) return null;
  return (
    <span key={startedAt} className="absolute left-1/2 top-1/2 pointer-events-none z-10" aria-hidden="true">
      {PIECES.map((piece, i) => (
        <motion.span
          key={i}
          className={`absolute rounded-full ${piece.isLeaf ? 'w-2.5 h-1.5' : 'w-1.5 h-1.5'}`}
          style={{ backgroundColor: piece.color }}
          initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
          animate={{ x: piece.x, y: [0, piece.y - 6, piece.y + 8], scale: 1, opacity: [1, 1, 0], rotate: piece.rotate }}
          transition={{ duration: 0.8, ease: 'easeOut', times: [0, 0.6, 1] }}
        />
      ))}
    </span>
  );
};

export default Sprinkle;
