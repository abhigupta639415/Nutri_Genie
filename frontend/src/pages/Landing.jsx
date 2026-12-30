import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Theme } from '@astryxdesign/core/theme';
import { Button } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { useAuth } from '../context/AuthContext';
import { PageContainer } from '../components/PageContainer';
import Thali from '../components/Thali';
import { displayType, easeOut } from '../components/motion';
import { AnimatedCounter } from '../components/ui';
import { sampleDays, slotLabels } from '../data/sampleDays';
import { nutrigenieTheme } from '../theme/built/nutrigenie';

const steps = [
  {
    title: 'Tell us about you',
    text: 'Your age, height, weight, activity level, goal and diet.',
  },
  {
    title: 'Get your numbers and your meals',
    text: 'We work out your daily calories, protein, carbs and fat, then fill each day with Indian dishes that add up to them.',
  },
  {
    title: 'Tick things off as you go',
    text: 'Mark meals eaten and workouts done. Log your weight and your targets update with it.',
  },
];

const alsoIncluded = [
  {
    title: 'NutriBot',
    text: 'Ask about late-night snacks, fasting days or what to eat before a workout, and get an answer about Indian food.',
  },
  {
    title: 'Progress charts',
    text: 'See your weight, calories, water and sleep over the past week or month.',
  },
  {
    title: 'Daily tasks',
    text: 'Keep a checklist for water, meals, sleep and training, with repeats and due dates.',
  },
];

// Each word rises out of its own line, left to right. The padding keeps the tails of y and p from being cut.
const RisingHeadline = ({ text }) =>
  text.split(' ').map((word, i) => (
    <React.Fragment key={i}>
      <span className="inline-block overflow-hidden align-bottom pb-[0.18em] -mb-[0.18em]">
        <motion.span
          className="inline-block"
          initial={{ y: '115%' }}
          animate={{ y: 0 }}
          transition={{ duration: 0.7, ease: easeOut, delay: 0.05 + i * 0.06 }}
        >
          {word}
        </motion.span>
      </span>{' '}
    </React.Fragment>
  ));

// The rule under a step, drawn when the step is scrolled to.
const DrawnRule = () => (
  <motion.span
    aria-hidden="true"
    className="absolute left-0 right-0 bottom-0 h-px bg-line origin-left"
    initial={{ scaleX: 0 }}
    whileInView={{ scaleX: 1 }}
    viewport={{ once: true, amount: 1 }}
    transition={{ duration: 0.9, ease: easeOut }}
  />
);

// What the food scan does, shown once on the photo: the frame closes in, then a line passes over the plate.
const ScanFrame = () => (
  <motion.div
    aria-hidden="true"
    className="absolute inset-x-6 top-6 bottom-40 sm:inset-x-10 sm:top-10"
    initial="before"
    whileInView="scan"
    viewport={{ once: true, amount: 0.7 }}
  >
    {['left-0 top-0 border-l-4 border-t-4 rounded-tl-xl', 'right-0 top-0 border-r-4 border-t-4 rounded-tr-xl', 'left-0 bottom-0 border-l-4 border-b-4 rounded-bl-xl', 'right-0 bottom-0 border-r-4 border-b-4 rounded-br-xl'].map((corner) => (
      <motion.span
        key={corner}
        className={`absolute w-10 h-10 border-turmeric ${corner}`}
        variants={{ before: { opacity: 0, scale: 1.6 }, scan: { opacity: 1, scale: 1 } }}
        transition={{ duration: 0.5, ease: easeOut }}
      />
    ))}
    <motion.span
      className="absolute inset-x-2 h-1 rounded-full bg-turmeric"
      variants={{ before: { top: '4%', opacity: 0 }, scan: { top: ['4%', '96%', '96%'], opacity: [0, 1, 1, 0] } }}
      transition={{ duration: 1.8, delay: 0.5, ease: 'easeInOut' }}
    />
  </motion.div>
);

const Landing = () => {
  const { user } = useAuth();
  const [diet, setDiet] = useState('vegetarian');
  const [slot, setSlot] = useState('lunch');

  const meals = sampleDays[diet].meals.map((meal) => ({ ...meal, label: slotLabels[meal.slot] }));
  const current = meals.find((meal) => meal.slot === slot);
  const totalCalories = meals.reduce((sum, meal) => sum + meal.calories, 0);
  const totalProtein = meals.reduce((sum, meal) => sum + meal.protein, 0);

  const startHref = user ? '/dashboard' : '/register';
  const startLabel = user ? 'Open my dashboard' : 'Make my plan';

  return (
    <>
      {/* Always light: the yellow is the same in both modes, so the controls on it must be too. */}
      <Theme theme={nutrigenieTheme} mode="light">
        <section className="bg-turmeric text-[#10241B] overflow-hidden">
          <PageContainer className="grid lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-14 items-center py-12 lg:py-16">
            <div>
              <h1 className="font-extrabold leading-[0.92] text-[clamp(3.25rem,8.2vw,7.5rem)]" style={displayType}>
                <RisingHeadline text="Keep the roti. Hit your numbers." />
              </h1>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.55 }}>
                <p className="mt-6 max-w-[34rem] text-lg sm:text-xl leading-snug">
                  NutriGenie works out the calories and protein you need, then plans your day around Indian food you
                  already cook.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Button label={startLabel} variant="primary" size="lg" href={startHref} className="h-12 px-6 text-lg" />
                  <Button label="See how it works" variant="secondary" size="lg" href="#how-it-works" as="a" className="h-12 px-6 text-lg" />
                </div>
              </motion.div>
            </div>

            <div className="min-w-0">
              <Thali meals={meals} selected={slot} onSelect={setSlot} className="w-full max-w-[30rem] mx-auto" />

              <div className="mt-6 max-w-[30rem] mx-auto">
                <div className="flex items-start justify-between gap-6 min-h-[4.5rem]" aria-live="polite">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={current.name}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16 }}
                    >
                      <p className="text-base">{current.label}</p>
                      <p className="text-xl font-bold leading-tight">{current.name}</p>
                    </motion.div>
                  </AnimatePresence>
                  <p className="shrink-0 text-right leading-tight">
                    <AnimatedCounter value={current.calories} suffix=" kcal" duration={0.5} className="block text-xl font-bold" />
                    <AnimatedCounter value={current.protein} suffix=" g protein" duration={0.5} className="block text-base" />
                  </p>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <SegmentedControl label="Choose a diet" value={diet} onChange={setDiet} className="w-max max-w-none">
                    {Object.entries(sampleDays).map(([value, { label }]) => (
                      <SegmentedControlItem key={value} value={value} label={label} />
                    ))}
                  </SegmentedControl>
                </div>
                <p className="mt-4 text-base leading-snug">
                  This day comes to {totalCalories.toLocaleString('en-IN')} kcal and {totalProtein} g of protein in standard
                  portions. Your plan sizes the portions to your own target.
                </p>
              </div>
            </div>
          </PageContainer>
        </section>
      </Theme>

      <section id="how-it-works" className="scroll-mt-16">
        <PageContainer className="py-16 lg:py-24 grid lg:grid-cols-[1fr_2fr] gap-10 lg:gap-16">
          <h2 className="text-4xl lg:text-6xl font-extrabold leading-[0.95]" style={displayType}>
            From sign-up to today's lunch
          </h2>
          <ol className="border-t-2 border-ink">
            {steps.map((step, index) => (
              <li key={step.title} className="grid grid-cols-[3rem_1fr] sm:grid-cols-[5rem_1fr] py-6 relative">
                <span className="text-4xl font-extrabold text-accent leading-none" style={displayType}>
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-2xl font-bold leading-tight">{step.title}</h3>
                  <p className="mt-1.5 text-lg text-ink-soft leading-snug max-w-[36rem]">{step.text}</p>
                </div>
                <DrawnRule />
              </li>
            ))}
          </ol>
        </PageContainer>
      </section>

      <section>
        <PageContainer className="pb-16 lg:pb-24 grid lg:grid-cols-[7fr_5fr] gap-4">
          <figure className="relative min-h-[22rem] lg:min-h-[30rem] rounded-2xl overflow-hidden bg-[#0F452E] flex items-end">
            <img
              src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80"
              alt="A bowl of paneer, eggs, sweetcorn and salad seen from above"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover text-white"
            />
            <ScanFrame />
            <figcaption className="relative m-4 p-5 rounded-xl bg-[#10241B] text-white max-w-[24rem]">
              <h2 className="text-2xl font-bold leading-tight">Scan your plate</h2>
              <p className="mt-1 text-base leading-snug">
                Take a photo of your food. NutriGenie names the dish and estimates its calories and protein.
              </p>
            </figcaption>
          </figure>
          <figure className="relative min-h-[22rem] lg:min-h-[30rem] rounded-2xl overflow-hidden bg-[#6C1238] flex items-end">
            <img
              src="https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=900&q=80"
              alt="A hand gripping a loaded barbell"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover text-white"
            />
            <figcaption className="relative m-4 p-5 rounded-xl bg-beetroot-600 text-white max-w-[24rem]">
              <h2 className="text-2xl font-bold leading-tight">Train at home or at the gym</h2>
              <p className="mt-1 text-base leading-snug">
                A seven-day routine of yoga, cardio and strength work, set to your goal.
              </p>
            </figcaption>
          </figure>
        </PageContainer>
      </section>

      <section className="border-t border-line">
        <PageContainer className="py-12 lg:py-16 grid md:grid-cols-3 gap-8 lg:gap-12">
          {alsoIncluded.map((item) => (
            <div key={item.title}>
              <h3 className="text-2xl font-bold">{item.title}</h3>
              <p className="mt-1.5 text-lg text-ink-soft leading-snug">{item.text}</p>
            </div>
          ))}
        </PageContainer>
      </section>

      <Theme theme={nutrigenieTheme} mode="dark">
        <section className="bg-[#14593B] text-white overflow-hidden">
          <PageContainer className="grid lg:grid-cols-[1.2fr_1fr] items-center gap-10 pt-16 lg:pt-20">
            <div className="lg:pb-20">
              <h2 className="text-4xl lg:text-7xl font-extrabold leading-[0.95] max-w-[14ch]" style={displayType}>
                What's on your plate tomorrow?
              </h2>
              <Button label={startLabel} variant="primary" size="lg" href={startHref} className="mt-8 h-12 px-6 text-lg" />
            </div>
            {/* The plate from the top of the page, with the diet chosen there, served again. */}
            <div className="h-[13rem] sm:h-[16rem] lg:h-[24rem] self-end">
              <Thali meals={meals} serveInView className="w-full max-w-[26rem] lg:max-w-[34rem] mx-auto" />
            </div>
          </PageContainer>
        </section>
      </Theme>

      <footer>
        <PageContainer className="py-8 flex flex-col sm:flex-row justify-between gap-3 text-base text-ink-soft">
          <p>© {new Date().getFullYear()} NutriGenie</p>
          <p className="max-w-[40rem] sm:text-right">
            NutriGenie gives general guidance, not medical advice. If you have a condition such as diabetes, check your plan
            with your doctor or dietitian.
          </p>
        </PageContainer>
      </footer>
    </>
  );
};

export default Landing;
