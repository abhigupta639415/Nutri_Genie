import React, { useState } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { Button } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { useAuth } from '../context/AuthContext';
import { PageContainer } from '../components/PageContainer';
import Thali from '../components/Thali';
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

const displayType = { fontStretch: '82%', letterSpacing: '-0.02em' };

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
                Keep the roti. Hit your numbers.
              </h1>
              <p className="mt-6 max-w-[34rem] text-lg sm:text-xl leading-snug">
                NutriGenie works out the calories and protein you need, then plans your day around Indian food you already
                cook.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button label={startLabel} variant="primary" size="lg" href={startHref} className="h-12 px-6 text-lg" />
                <Button label="See how it works" variant="secondary" size="lg" href="#how-it-works" as="a" className="h-12 px-6 text-lg" />
              </div>
            </div>

            <div className="min-w-0">
              <Thali meals={meals} selected={slot} onSelect={setSlot} className="w-full max-w-[30rem] mx-auto" />

              <div className="mt-6 max-w-[30rem] mx-auto">
                <div className="flex items-start justify-between gap-6 min-h-[4.5rem]" aria-live="polite">
                  <div>
                    <p className="text-base">{current.label}</p>
                    <p className="text-xl font-bold leading-tight">{current.name}</p>
                  </div>
                  <p className="shrink-0 text-right leading-tight">
                    <span className="block text-xl font-bold tabular-nums">{current.calories} kcal</span>
                    <span className="block text-base tabular-nums">{current.protein} g protein</span>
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
              <li key={step.title} className="grid grid-cols-[3rem_1fr] sm:grid-cols-[5rem_1fr] py-6 border-b border-line">
                <span className="text-4xl font-extrabold text-accent leading-none" style={displayType}>
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-2xl font-bold leading-tight">{step.title}</h3>
                  <p className="mt-1.5 text-lg text-ink-soft leading-snug max-w-[36rem]">{step.text}</p>
                </div>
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
        <section className="bg-[#14593B] text-white">
          <PageContainer className="py-16 lg:py-20 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <h2 className="text-4xl lg:text-7xl font-extrabold leading-[0.95] max-w-[14ch]" style={displayType}>
              What's on your plate tomorrow?
            </h2>
            <Button label={startLabel} variant="primary" size="lg" href={startHref} className="h-12 px-6 text-lg self-start lg:self-auto" />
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
