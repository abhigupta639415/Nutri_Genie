import React from 'react';
import { motion } from 'framer-motion';
import Logo from './Logo';
import Thali from './Thali';
import { displayType, easeOut } from './motion';
import { sampleDays, slotLabels } from '../data/sampleDays';

// Sign-in pages: the form on one side and, on wide screens, a served thali on the other.
// `diet` changes what is in the bowls.
const AuthLayout = ({ title, children, panelText, diet = 'vegetarian', isWide = false, form }) => {
  const day = sampleDays[diet] || sampleDays.vegetarian;
  const meals = day.meals.map((meal) => ({ ...meal, label: slotLabels[meal.slot] }));

  return (
    <div className={`min-h-[calc(100vh-4rem)] grid ${isWide ? 'lg:grid-cols-[2fr_3fr]' : 'lg:grid-cols-2'}`}>
      <aside className="hidden lg:block bg-turmeric text-[#10241B]">
        <div className="sticky top-16 h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-10 p-10 overflow-hidden">
          <Thali meals={meals} className="w-full max-w-[min(26rem,52vh)]" />
          <p className="text-4xl xl:text-5xl font-extrabold leading-[0.95] text-center max-w-[14ch]" style={displayType}>
            {panelText}
          </p>
        </div>
      </aside>

      <div className="flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: easeOut }}
          className={`w-full ${isWide ? 'max-w-2xl' : 'max-w-md'}`}
        >
          <div className="lg:hidden mb-6">
            <Logo size={48} />
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold leading-none text-ink" style={displayType}>
            {title}
          </h1>
          <div className="mt-3 mb-8 text-lg text-ink-soft leading-snug">{children}</div>
          {form}
        </motion.div>
      </div>
    </div>
  );
};

export default AuthLayout;
