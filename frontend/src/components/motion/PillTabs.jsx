import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { slide } from './tokens';

// A row of choices where the highlight slides from the old choice to the new one.
const PillTabs = ({ label, options, value, onChange, className = '' }) => {
  const id = useId();
  return (
    <motion.div layoutScroll role="group" aria-label={label} className={`flex items-center gap-1 overflow-x-auto rounded-xl bg-muted p-1 ${className}`}>
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(option.value)}
            className={`relative shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
              isSelected ? 'text-accent-on' : 'text-ink-soft hover:text-ink'
            }`}
          >
            {isSelected && <motion.span layoutId={id} transition={slide} className="absolute inset-0 rounded-lg bg-accent" />}
            <span className="relative">{option.label}</span>
          </button>
        );
      })}
    </motion.div>
  );
};

export default PillTabs;
