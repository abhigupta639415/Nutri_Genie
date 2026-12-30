import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { easeOut } from './motion';

const grams = (value) => Math.round(value || 0).toLocaleString('en-IN');

// Protein, carbs and fat, each as wide as the calories it brings. Pours in from the left.
const MacroBar = ({ protein = 0, carbs = 0, fats = 0, className = '' }) => {
  const reduceMotion = useReducedMotion();
  const parts = [
    { label: 'Protein', value: protein, kcal: protein * 4, className: 'bg-beetroot-600 text-white' },
    { label: 'Carbs', value: carbs, kcal: carbs * 4, className: 'bg-turmeric text-[#10241B]' },
    { label: 'Fat', value: fats, kcal: fats * 9, className: 'bg-leaf-600 text-white' },
  ];
  return (
    <motion.div
      className={`flex rounded-xl overflow-hidden ${className}`}
      initial={reduceMotion ? false : { clipPath: 'inset(0 100% 0 0 round 0.75rem)' }}
      animate={{ clipPath: 'inset(0 0% 0 0 round 0.75rem)' }}
      transition={{ duration: 0.9, ease: easeOut, delay: 0.15 }}
    >
      {parts.map((part) => (
        <div
          key={part.label}
          className={`${part.className} px-3 sm:px-4 py-3 min-w-[5.5rem] transition-[flex-grow] duration-700 ease-out`}
          style={{ flexGrow: Math.max(part.kcal, 1), flexBasis: 0 }}
        >
          <p className="text-base leading-tight">{part.label}</p>
          <p className="text-2xl font-extrabold leading-tight tabular-nums">{grams(part.value)} g</p>
        </div>
      ))}
    </motion.div>
  );
};

export default MacroBar;
