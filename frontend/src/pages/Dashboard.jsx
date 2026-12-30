import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Pencil, SlidersHorizontal } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { IconButton } from '@astryxdesign/core/IconButton';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { PageContainer } from '../components/PageContainer';
import MacroBar from '../components/MacroBar';
import Thali from '../components/Thali';
import { ProgressBar, displayType, duration, easeOut } from '../components/motion';
import { AnimatedCounter } from '../components/ui';
import { slotLabels } from '../data/sampleDays';

const goalOptions = [
  { value: 'weight_loss', label: 'Lose weight' },
  { value: 'weight_gain', label: 'Gain weight' },
  { value: 'muscle_gain', label: 'Build muscle' },
  { value: 'maintenance', label: 'Stay at my weight' },
];

const activityOptions = [
  { value: 'sedentary', label: 'Mostly sitting' },
  { value: 'light', label: 'Light, 1-2 workouts a week' },
  { value: 'moderate', label: 'Moderate, 3-5 workouts a week' },
  { value: 'active', label: 'Active, workout every day' },
  { value: 'very_active', label: 'Very active, athlete' },
];

// Only the diets the backend accepts (see dietaryPreference in backend/models/User.js).
const dietOptions = [
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'non_vegetarian', label: 'Non-vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'diabetic_friendly', label: 'Diabetic-friendly' },
];

const durationOptions = [
  { value: 'weeks-1', label: '1 week' },
  { value: 'weeks-2', label: '2 weeks' },
  { value: 'weeks-4', label: '4 weeks' },
  { value: 'weeks-8', label: '8 weeks' },
  { value: 'weeks-12', label: '12 weeks' },
  { value: 'days-30', label: '30 days' },
  { value: 'custom', label: 'Another length' },
];

const labelOf = (options, value, fallback) => options.find((o) => o.value === value)?.label || fallback;
const number = (value) => Math.round(value || 0).toLocaleString('en-IN');

const SLOTS = ['breakfast', 'lunch', 'snacks', 'dinner'];

// Finds today's meals in the saved plan. Returns null before the plan starts or after it ends.
const getToday = (diet, user) => {
  const days = (diet?.mealPlan?.weeks || []).flatMap((week) => week.days || []);
  if (days.length === 0) return null;

  const start = new Date(diet.startDate || diet.planStartDate || user?.planStartDate || Date.now());
  start.setHours(0, 0, 0, 0);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const dayNumber = Math.round((now - start) / 86400000) + 1;
  if (dayNumber < 1 || dayNumber > days.length) return null;

  const plan = days[dayNumber - 1].meals || {};
  const completed = new Set(diet.completedMeals || []);
  const meals = SLOTS.filter((slot) => plan[slot]).map((slot) => ({ ...plan[slot], slot, label: slotLabels[slot] }));
  return {
    dayNumber,
    totalDays: days.length,
    meals,
    eaten: new Set(SLOTS.filter((slot) => completed.has(`day${dayNumber}-${slot}`))),
  };
};

const WeightLine = ({ points }) => {
  const reduceMotion = useReducedMotion();
  const weights = points.map((p) => p.weight);
  const min = Math.min(...weights);
  const range = Math.max(...weights) - min || 1;
  const coords = weights.map((w, i) => [6 + (i / (weights.length - 1)) * 288, 58 - ((w - min) / range) * 46]);
  const [lastX, lastY] = coords[coords.length - 1];
  return (
    <svg viewBox="0 0 300 66" className="w-full mt-4" role="img" aria-label={`Weight this week, from ${weights[0]} to ${weights[weights.length - 1]} kg`}>
      <motion.polyline
        points={coords.map((c) => c.join(',')).join(' ')}
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
        initial={{ pathLength: reduceMotion ? 1 : 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.1, ease: easeOut, delay: 0.3 }}
      />
      <motion.circle
        cx={lastX}
        cy={lastY}
        r="5"
        fill="var(--color-accent)"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.25, delay: 1.1 }}
      />
    </svg>
  );
};

const Dashboard = () => {
  const { user, updateProfile } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState(null);

  const [selectedSlot, setSelectedSlot] = useState('lunch');

  // Settings form state
  const [settingsForm, setSettingsForm] = useState({
    goal: '',
    activityLevel: '',
    dietaryPreference: '',
    foodPreferences: '',
    allergies: '',
  });
  const [selectedDuration, setSelectedDuration] = useState('weeks-4');
  const [customDays, setCustomDays] = useState('');

  // Inline weight editing state
  const [isEditingWeight, setIsEditingWeight] = useState(false);
  const [weightInput, setWeightInput] = useState(null);
  const [savingWeight, setSavingWeight] = useState(false);
  const [weightError, setWeightError] = useState('');
  // True while a number field shows its own error for text it can't accept
  const [hasEntryError, setHasEntryError] = useState(false);

  const getWeightCaption = () => {
    const userId = user?._id || user?.id;
    const localUpdated = userId ? localStorage.getItem(`nutrigenie_weight_last_updated_${userId}`) : null;
    const dateToUse = localUpdated || (user?.updatedAt && user?.createdAt && (new Date(user.updatedAt).getTime() - new Date(user.createdAt).getTime() > 2000) ? user.updatedAt : null);

    if (dateToUse) {
      const d = new Date(dateToUse);
      return `Last updated ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
    }
    return 'Recorded at onboarding';
  };

  const handleStartEditWeight = () => {
    setWeightInput(user?.weight ?? null);
    setWeightError('');
    setHasEntryError(false);
    setIsEditingWeight(true);
  };

  const handleCancelEditWeight = () => {
    setIsEditingWeight(false);
    setWeightError('');
  };

  const handleSaveWeight = async (e) => {
    if (e) e.preventDefault();
    if (hasEntryError) return;
    const val = Number(weightInput);
    if (!val || val < 20 || val > 300) {
      setWeightError('Enter a weight from 20 to 300 kg');
      return;
    }

    setSavingWeight(true);
    setWeightError('');
    try {
      const token = localStorage.getItem('token');
      const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

      // Log to Progress collection in MongoDB so today's entry and weight trajectory are updated
      await api.post(
        '/api/progress',
        { weight: val },
        { headers: authHeaders }
      );

      // Sync user profile weight
      await updateProfile({ weight: val });

      const userId = user?._id || user?.id;
      if (userId) {
        localStorage.setItem(`nutrigenie_weight_last_updated_${userId}`, new Date().toISOString());
      }
      // Refetch /api/diet/plan and summary so all derived metrics update immediately
      await fetchDashboardData();
      setIsEditingWeight(false);
    } catch (err) {
      console.error('Failed to update weight:', err);
      setWeightError(err.response?.data?.message || 'Failed to update weight');
    } finally {
      setSavingWeight(false);
    }
  };

  // Per-user duration key
  const getDurationKey = useCallback(() => {
    const userId = user?._id || user?.id || 'guest';
    return `nutrigenie_plan_duration_${userId}`;
  }, [user]);

  // Initialize settings from user profile
  useEffect(() => {
    if (user) {
      setSettingsForm({
        goal: user.goal || 'maintenance',
        activityLevel: user.activityLevel || 'moderate',
        dietaryPreference: user.dietaryPreference || 'vegetarian',
        foodPreferences: user.foodPreferences || '',
        allergies: user.allergies || '',
      });
      if (user.durationUnit === 'days' && user.planDurationDays === 30) {
        setSelectedDuration('days-30');
      } else if (user.planDurationWeeks) {
        setSelectedDuration(`weeks-${user.planDurationWeeks}`);
      } else {
        setSelectedDuration('weeks-4');
      }
    }
  }, [user, getDurationKey]);

  // Fetch dashboard data
  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('token');
      const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

      const [dietResponse, progressResponse] = await Promise.all([
        api.get('/api/diet/plan', { headers: authHeaders }),
        api.get('/api/progress/summary?period=week', { headers: authHeaders }),
      ]);

      setStats({
        diet: dietResponse.data,
        progress: progressResponse.data,
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Save settings handler
  const handleSaveSettings = async () => {
    if (!settingsForm.goal || !settingsForm.activityLevel || !settingsForm.dietaryPreference) {
      setSaveError('Please select a valid fitness goal, activity level, and dietary preference.');
      return;
    }

    if (selectedDuration === 'custom' && (hasEntryError || !(customDays >= 1 && customDays <= 90))) {
      setSaveError('Enter the number of days, from 1 to 90.');
      return;
    }

    setSaving(true);
    setSaveSuccess(false);
    setSaveError(null);
    try {
      let weeks = 4;
      let days = 28;
      let durationUnit = 'weeks';

      if (selectedDuration.startsWith('weeks-')) {
        weeks = parseInt(selectedDuration.split('-')[1], 10);
        days = weeks * 7;
        durationUnit = 'weeks';
      } else if (selectedDuration === 'days-30') {
        days = 30;
        weeks = Math.ceil(30 / 7);
        durationUnit = 'days';
      } else if (selectedDuration === 'custom' && customDays) {
        days = Math.max(1, Math.min(90, parseInt(customDays, 10) || 30));
        weeks = Math.max(1, Math.min(12, Math.ceil(days / 7)));
        durationUnit = 'days';
      }

      await updateProfile({
        goal: settingsForm.goal,
        activityLevel: settingsForm.activityLevel,
        dietaryPreference: settingsForm.dietaryPreference,
        foodPreferences: settingsForm.foodPreferences,
        allergies: settingsForm.allergies,
        planDurationWeeks: weeks,
        planDurationDays: days,
        durationUnit,
      });

      localStorage.setItem(getDurationKey(), String(days));

      // Trigger Gemini diet plan generation dynamically
      const genRes = await api.post('/api/diet/generate', {
        planDurationWeeks: weeks,
        planDurationDays: days,
        durationUnit,
        foodPreferences: settingsForm.foodPreferences,
        allergies: settingsForm.allergies,
        forceRegenerate: true,
      });

      if (genRes.data?.metrics && genRes.data?.macros) {
        setStats((prev) => ({
          ...prev,
          diet: {
            ...prev?.diet,
            metrics: genRes.data.metrics,
            macros: genRes.data.macros,
            planDurationWeeks: genRes.data.planDurationWeeks,
            planDurationDays: genRes.data.planDurationDays,
            mealPlan: genRes.data.plan,
          },
        }));
      }

      await fetchDashboardData();
      setShowSettings(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 5000);
    } catch (error) {
      console.error('Error saving settings and generating plan:', error);
      const errMsg = error.response?.data?.message || error.message || 'Please try again.';
      setSaveError(errMsg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <PageContainer className="py-8 lg:py-10">
        <Skeleton width={320} height={48} />
        <div className="mt-8 grid xl:grid-cols-[1fr_20rem] gap-4">
          <Skeleton height={440} />
          <Skeleton height={440} index={1} />
        </div>
      </PageContainer>
    );
  }

  const metrics = stats?.diet?.metrics;
  const macros = stats?.diet?.macros;
  const target = metrics?.targetCalories || 0;
  const today = getToday(stats?.diet, user);
  const selectedMeal = today?.meals.find((meal) => meal.slot === selectedSlot) || today?.meals[0];
  const eatenCalories = (today?.meals || [])
    .filter((meal) => today.eaten.has(meal.slot))
    .reduce((sum, meal) => sum + (meal.calories || 0), 0);

  const summary = stats?.progress?.summary;
  const weightPoints = (stats?.progress?.chartData || []).filter((point) => point.weight);
  const tips = stats?.diet?.tips || [];
  const updateSettings = (changes) => setSettingsForm((prev) => ({ ...prev, ...changes }));

  return (
    <PageContainer className="py-8 lg:py-10">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl lg:text-5xl font-extrabold leading-none" style={displayType}>
            {user?.name ? `Hello, ${user.name.split(' ')[0]}` : 'Hello'}
          </h1>
          <p className="mt-2 text-lg text-ink-soft">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
            {today && `, day ${today.dayNumber} of ${today.totalDays}`}
          </p>
        </div>
        <Button
          label="Change my plan"
          variant="secondary"
          icon={<SlidersHorizontal size={16} />}
          onClick={() => {
            setSaveError(null);
            setHasEntryError(false);
            setShowSettings(true);
          }}
        />
      </header>

      {saveSuccess && (
        <Banner className="mt-6" status="success" title="Plan updated" description="Your targets and meals have been worked out again." />
      )}

      <div className="mt-8 grid xl:grid-cols-[1fr_20rem] gap-4 items-start">
        <div className="space-y-4 min-w-0">
          {/* Today's plate */}
          <section className="rounded-2xl bg-[#14593B] text-white p-5 sm:p-8">
            {today && selectedMeal ? (
              <div className="grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] 2xl:grid-cols-[minmax(0,20rem)_1fr] gap-8 items-center">
                <Thali
                  meals={today.meals}
                  selected={selectedMeal.slot}
                  onSelect={setSelectedSlot}
                  eaten={today.eaten}
                  className="w-full max-w-[20rem] mx-auto"
                />
                <div className="min-w-0">
                  <h2 className="text-3xl font-extrabold leading-none" style={displayType}>
                    Today's plate
                  </h2>
                  <p className="mt-2 text-lg text-white/85 tabular-nums">
                    <AnimatedCounter value={eatenCalories} /> of {number(target)} kcal eaten
                  </p>
                  <ProgressBar
                    value={target ? (eatenCalories / target) * 100 : 0}
                    label="Calories eaten today"
                    className="mt-3 h-2"
                    trackClassName="bg-white/20"
                    barClassName="bg-turmeric"
                  />
                  <ul className="mt-5 border-t border-white/25">
                    {today.meals.map((meal) => {
                      const isEaten = today.eaten.has(meal.slot);
                      const isSelected = meal.slot === selectedMeal.slot;
                      return (
                        <li key={meal.slot} className="border-b border-white/25">
                          <button
                            type="button"
                            aria-expanded={isSelected}
                            onClick={() => setSelectedSlot(meal.slot)}
                            className="w-full py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-turmeric"
                          >
                            <span className="flex items-baseline justify-between gap-4">
                              <span className={isSelected ? 'text-turmeric font-bold text-lg' : 'text-lg'}>
                                {meal.label}
                                {isEaten && <span className="text-white/85 font-normal"> (eaten)</span>}
                              </span>
                              <span className="tabular-nums shrink-0">{number(meal.calories)} kcal</span>
                            </span>
                            <AnimatePresence initial={false}>
                              {isSelected && (
                                <motion.span
                                  className="block overflow-hidden text-white/85 leading-snug"
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: duration.base, ease: easeOut }}
                                >
                                  <span className="block pt-0.5">
                                    {meal.name}. {number(meal.protein)} g protein.
                                  </span>
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <Link
                    to="/diet#today"
                    className="inline-block mt-5 px-4 py-2 rounded-[0.625rem] bg-turmeric text-[#1D1600] font-bold transition-colors hover:bg-[#FFD05A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {today.meals.every((meal) => today.eaten.has(meal.slot)) ? "See today's meals" : 'Mark meals as eaten'}
                  </Link>
                </div>
              </div>
            ) : (
              <div className="max-w-[32rem]">
                <h2 className="text-3xl font-extrabold leading-none" style={displayType}>
                  No meals planned for today
                </h2>
                <p className="mt-3 text-lg text-white/85 leading-snug">
                  Open your diet plan to see the full schedule, or change your plan to make a new one.
                </p>
                <Link to="/diet" className="inline-block mt-5 px-4 py-2 rounded-[0.625rem] bg-turmeric text-[#1D1600] font-bold">
                  Open diet plan
                </Link>
              </div>
            )}
          </section>

          {/* Daily target, split by where the calories come from */}
          <section className="rounded-2xl bg-card border border-line p-5 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className="text-2xl font-bold">Your daily target</h2>
              <p className="text-3xl font-extrabold tabular-nums" style={displayType}>
                <AnimatedCounter value={target} suffix=" kcal" />
              </p>
            </div>
            {macros && <MacroBar protein={macros.protein} carbs={macros.carbs} fats={macros.fats} className="mt-5" />}
            <p className="mt-5 text-base text-ink-soft leading-snug max-w-[44rem]">
              Your body uses about {number(metrics?.bmr)} kcal a day at rest and {number(metrics?.tdee)} kcal with your
              activity. Your target is set from that for your goal: {labelOf(goalOptions, user?.goal, 'Stay healthy').toLowerCase()}.
            </p>
          </section>

          {tips.length > 0 && (
            <section className="rounded-2xl bg-card border border-line p-5 sm:p-8">
              <h2 className="text-2xl font-bold">Tips for your plan</h2>
              <ul className="mt-4 grid md:grid-cols-2 gap-x-10">
                {tips.map((tip) => (
                  <li key={tip} className="py-3 border-t border-line text-base leading-snug">
                    {tip}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="rounded-2xl bg-card border border-line divide-y divide-line">
          <section className="p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Weight</h2>
              <IconButton label="Update weight" tooltip="Update weight" variant="ghost" size="sm" icon={<Pencil size={16} />} onClick={handleStartEditWeight} />
            </div>
            <p className="text-5xl font-extrabold leading-none mt-1 tabular-nums" style={displayType}>
              <AnimatedCounter value={user?.weight || 0} decimals={Number.isInteger(user?.weight || 0) ? 0 : 1} suffix=" kg" />
            </p>
            <p className="mt-2 text-base text-ink-soft">{getWeightCaption()}</p>
            {weightPoints.length > 1 && <WeightLine points={weightPoints} />}
          </section>

          <section className="p-5 sm:p-6">
            <h2 className="text-lg font-bold">Body mass index</h2>
            <p className="text-3xl font-extrabold leading-none mt-2 tabular-nums" style={displayType}>
              {metrics?.bmi?.value || 'Not available'}
            </p>
            {metrics?.bmi?.category && <p className="mt-2 text-base text-ink-soft">{metrics.bmi.category}</p>}
          </section>

          {summary && (
            <section className="p-5 sm:p-6">
              <h2 className="text-lg font-bold">This week</h2>
              <dl className="mt-3 space-y-2 text-base">
                {[
                  ['Days logged', summary.totalDays || 0],
                  ['Calories a day, average', number(summary.averageCaloriesConsumed)],
                  ['Workouts', summary.totalWorkouts || 0],
                  ['Weight change', `${summary.weightChange > 0 ? '+' : ''}${summary.weightChange || 0} kg`],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4">
                    <dt className="text-ink-soft">{label}</dt>
                    <dd className="font-bold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <Link to="/progress" className="inline-block mt-4 font-bold text-accent underline underline-offset-4">
                See all progress
              </Link>
            </section>
          )}
        </aside>
      </div>

      <Dialog isOpen={isEditingWeight} onOpenChange={handleCancelEditWeight} purpose="form" width={400}>
        <DialogHeader title="Update weight" subtitle="Your calorie target updates with it." onOpenChange={handleCancelEditWeight} />
        {isEditingWeight && (
          <form onSubmit={handleSaveWeight} noValidate className="pt-4 space-y-5">
            <NumberInput
              label="Weight in kg"
              width="100%"
              step={0.1}
              value={weightInput}
              onChange={setWeightInput}
              onEntryErrorChange={(error) => setHasEntryError(Boolean(error))}
              status={weightError ? { type: 'error', message: weightError } : undefined}
            />
            <div className="flex justify-end gap-3">
              <Button label="Cancel" variant="ghost" onClick={handleCancelEditWeight} />
              <Button label="Save weight" type="submit" variant="primary" isLoading={savingWeight} />
            </div>
          </form>
        )}
      </Dialog>

      <Dialog isOpen={showSettings} onOpenChange={setShowSettings} purpose="form" width={640}>
        <DialogHeader
          title="Change my plan"
          subtitle="Saving works out your targets again and replaces your current meals."
          onOpenChange={setShowSettings}
        />
        <div className="pt-4 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Selector label="Goal" width="100%" options={goalOptions} value={settingsForm.goal} onChange={(goal) => updateSettings({ goal })} />
            <Selector
              label="Activity"
              width="100%"
              options={activityOptions}
              value={settingsForm.activityLevel}
              onChange={(activityLevel) => updateSettings({ activityLevel })}
            />
            <Selector
              label="Diet"
              width="100%"
              options={dietOptions}
              value={settingsForm.dietaryPreference}
              onChange={(dietaryPreference) => updateSettings({ dietaryPreference })}
            />
            <Selector label="Plan length" width="100%" options={durationOptions} value={selectedDuration} onChange={setSelectedDuration} />
          </div>
          {selectedDuration === 'custom' && (
            <NumberInput
              label="Number of days"
              description="From 1 to 90"
              width="100%"
              value={customDays === '' ? null : Number(customDays)}
              onChange={(value) => setCustomDays(value ?? '')}
              onEntryErrorChange={(error) => setHasEntryError(Boolean(error))}
            />
          )}
          <TextInput
            label="Foods you like"
            isOptional
            width="100%"
            placeholder="e.g. paneer, sattu, sprouted moong"
            value={settingsForm.foodPreferences}
            onChange={(foodPreferences) => updateSettings({ foodPreferences })}
          />
          <TextInput
            label="Allergies and foods to avoid"
            isOptional
            width="100%"
            placeholder="e.g. peanuts, dairy, gluten"
            value={settingsForm.allergies}
            onChange={(allergies) => updateSettings({ allergies })}
          />
          {saveError && <Banner status="error" title="Your plan was not updated" description={saveError} />}
          <div className="flex justify-end gap-3 pt-2">
            <Button label="Cancel" variant="ghost" onClick={() => setShowSettings(false)} />
            <Button label="Save and remake plan" variant="primary" isLoading={saving} onClick={handleSaveSettings} />
          </div>
        </div>
      </Dialog>
    </PageContainer>
  );
};

export default Dashboard;
