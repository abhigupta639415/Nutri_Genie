import React, { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../api';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Flame, Zap, Settings, Sparkles, RefreshCw, RotateCcw, Lock } from 'lucide-react';

import { SLOT_DEFAULTS } from '../utils/mealImageResolver';
import { useMealImage } from '../hooks/useMealImage';
import { Button, Card, Badge, Skeleton, AnimatedCounter } from '../components/ui';
import { AnimatedCheck, PillTabs, ProgressBar, Sprinkle, duration, easeOut } from '../components/motion';
import { PageContainer } from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import StatStrip from '../components/StatStrip';
import ThaliLoader from '../components/ThaliLoader';

const MealCardImage = ({
  day,
  mealName,
  mealType,
  explicitImage,
  excludeUrls,
  onUrlResolved,
  className,
}) => {
  const imageUrl = useMealImage(mealName, mealType, {
    explicitImage,
    excludeUrls,
  });

  useEffect(() => {
    if (onUrlResolved && imageUrl) {
      onUrlResolved(day, mealType, imageUrl);
    }
  }, [day, mealType, imageUrl, onUrlResolved]);

  return (
    <img
      src={imageUrl}
      alt={mealName}
      className={className}
      loading="lazy"
      onError={(e) => {
        e.target.onerror = null;
        e.target.src = SLOT_DEFAULTS[mealType] || SLOT_DEFAULTS.lunch;
      }}
    />
  );
};

// ─── Duration Presets ───────────────────────────────────────────────────────
const DURATION_PRESETS = [
  { label: '1 Week', weeks: 1, days: 7, unit: 'weeks' },
  { label: '2 Weeks', weeks: 2, days: 14, unit: 'weeks' },
  { label: '4 Weeks', weeks: 4, days: 28, unit: 'weeks' },
  { label: '8 Weeks', weeks: 8, days: 56, unit: 'weeks' },
  { label: '12 Weeks', weeks: 12, days: 84, unit: 'weeks' },
  { label: '30 Days', weeks: 5, days: 30, unit: 'days' },
];

const DietPlan = () => {
  const [resolvedMealImages, setResolvedMealImages] = useState({});

  const handleMealImageResolved = useCallback((dayNum, mealType, url) => {
    setResolvedMealImages((prev) => {
      const dayMap = prev[dayNum] || {};
      if (dayMap[mealType] === url) return prev;
      return {
        ...prev,
        [dayNum]: {
          ...dayMap,
          [mealType]: url,
        },
      };
    });
  }, []);
  const { user } = useAuth();
  const [dietData, setDietData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [weekDirection, setWeekDirection] = useState(0); // -1 or 1, the side the next week slides in from
  const [celebration, setCelebration] = useState(null); // the day whose last meal was just marked as eaten
  const [showDurationPicker, setShowDurationPicker] = useState(false);
  const [customDaysInput, setCustomDaysInput] = useState('');

  const [planDurationWeeks, setPlanDurationWeeks] = useState(4);
  const [planDurationDays, setPlanDurationDays] = useState(28);
  const [durationUnit, setDurationUnit] = useState('weeks');

  // Completed meals tracking
  const [completedMeals, setCompletedMeals] = useState(new Set());
  const [togglingMeals, setTogglingMeals] = useState(new Set());

  // Per-user duration storage key
  const getDurationKey = useCallback(() => {
    const userId = user?._id || user?.id || 'guest';
    return `nutrigenie_plan_duration_${userId}`;
  }, [user]);

  // Per-user completed meals storage key
  const getMealsStorageKey = useCallback(() => {
    const userId = user?._id || user?.id || 'guest';
    return `nutrigenie_completed_meals_${userId}`;
  }, [user]);

  // Read stored meals immediately on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(getMealsStorageKey());
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setCompletedMeals(new Set(parsed));
        }
      }
    } catch (e) {}
  }, [getMealsStorageKey]);

  const syncCompletedMeals = useCallback((mealsArrayOrSet) => {
    const arr = Array.isArray(mealsArrayOrSet) ? mealsArrayOrSet : Array.from(mealsArrayOrSet || []);
    setCompletedMeals((prev) => {
      const merged = new Set([...prev, ...arr]);
      try {
        localStorage.setItem(getMealsStorageKey(), JSON.stringify(Array.from(merged)));
      } catch (e) {}
      return merged;
    });
  }, [getMealsStorageKey]);

  useEffect(() => {
    if (!dietData) return;
    const list = Array.isArray(dietData.completedMealsList)
      ? dietData.completedMealsList
      : Array.isArray(dietData.completedMeals)
      ? dietData.completedMeals
      : Array.isArray(dietData.plan?.completedMeals)
      ? dietData.plan.completedMeals
      : [];
    if (list.length > 0) {
      syncCompletedMeals(list);
    }
  }, [dietData, syncCompletedMeals]);

  const fetchDietPlan = useCallback(
    async (forceRegen = false, targetWeeks = null, targetDays = null, targetUnit = null) => {
      setLoading(true);
      setError(null);

      try {
        const weeks = targetWeeks || user?.planDurationWeeks || 4;
        const days = targetDays || (targetWeeks ? targetWeeks * 7 : user?.planDurationDays || 28);
        const unit = targetUnit || user?.durationUnit || 'weeks';

        if (!forceRegen) {
          try {
            const cachedRes = await api.get(
              `/api/diet/cached?weeks=${weeks}&days=${days}&unit=${unit}`
            );
            if (
              cachedRes.data.hasCachedPlan &&
              cachedRes.data.plan &&
              cachedRes.data.plan.weeks?.length > 0
            ) {
              setDietData(cachedRes.data);
              const activeWeeks = cachedRes.data.planDurationWeeks || weeks;
              const activeDays = cachedRes.data.planDurationDays || activeWeeks * 7;
              setPlanDurationWeeks(activeWeeks);
              setPlanDurationDays(activeDays);
              setDurationUnit(cachedRes.data.durationUnit || unit);
              setLoading(false);
              return;
            }
          } catch (cacheErr) {
            console.warn('[DietPlan] Cache check failed, continuing to generate:', cacheErr.message);
          }
        }

        setGenerating(true);
        try {
          const genRes = await api.post('/api/diet/generate', {
            planDurationWeeks: weeks,
            planDurationDays: days,
            durationUnit: unit,
            foodPreferences: user?.foodPreferences || '',
            allergies: user?.allergies || '',
            forceRegenerate: forceRegen,
          });

          if (genRes.data && genRes.data.plan) {
            setDietData(genRes.data);
            const activeWeeks = genRes.data.planDurationWeeks || weeks;
            const activeDays = genRes.data.planDurationDays || activeWeeks * 7;
            setPlanDurationWeeks(activeWeeks);
            setPlanDurationDays(activeDays);
            setDurationUnit(genRes.data.durationUnit || unit);
            setLoading(false);
            setGenerating(false);
            return;
          }
        } catch (genErr) {
          console.warn('[DietPlan] Generation failed, trying fallback to any cached plan:', genErr.message);
        }

        try {
          const fallbackRes = await api.get('/api/diet/cached');
          if (fallbackRes.data.hasCachedPlan && fallbackRes.data.plan) {
            setDietData(fallbackRes.data);
            const activeWeeks = fallbackRes.data.planDurationWeeks || 4;
            setPlanDurationWeeks(activeWeeks);
            setPlanDurationDays(fallbackRes.data.planDurationDays || activeWeeks * 7);
            setDurationUnit(fallbackRes.data.durationUnit || 'weeks');
            setLoading(false);
            setGenerating(false);
            return;
          }
        } catch (fbErr) {
          console.error('[DietPlan] Fallback fetch also failed:', fbErr.message);
        }

        setError('Unable to load or generate meal plan. Please try again.');
      } catch (err) {
        console.error('[DietPlan] Unexpected error:', err);
        setError(err.response?.data?.message || err.message || 'Failed to load meal plan.');
      } finally {
        setLoading(false);
        setGenerating(false);
      }
    },
    [user]
  );

  useEffect(() => {
    fetchDietPlan();
  }, [fetchDietPlan]);

  const changeDuration = async (preset) => {
    setShowDurationPicker(false);
    setPlanDurationWeeks(preset.weeks);
    setPlanDurationDays(preset.days);
    setDurationUnit(preset.unit);
    setSelectedWeek(1);
    localStorage.setItem(getDurationKey(), String(preset.days));
    await fetchDietPlan(false, preset.weeks, preset.days, preset.unit);
  };

  const handleCustomDurationSubmit = async () => {
    const days = parseInt(customDaysInput, 10);
    if (!days || days < 1 || days > 90) {
      alert('Please enter a valid duration between 1 and 90 days.');
      return;
    }
    const weeks = Math.max(1, Math.min(12, Math.ceil(days / 7)));
    setShowDurationPicker(false);
    setPlanDurationWeeks(weeks);
    setPlanDurationDays(days);
    setDurationUnit('days');
    setSelectedWeek(1);
    localStorage.setItem(getDurationKey(), String(days));
    await fetchDietPlan(false, weeks, days, 'days');
  };

  const getMealForDay = (day, mealType) => {
    const plan = dietData?.plan || dietData?.mealPlan;
    if (!plan) return null;

    if (plan.weeks && plan.weeks.length > 0) {
      const weekIndex = Math.floor((day - 1) / 7);
      const dayInWeek = ((day - 1) % 7) + 1;
      const week = plan.weeks[weekIndex] || plan.weeks[weekIndex % plan.weeks.length] || plan.weeks[0];
      if (week && Array.isArray(week.days)) {
        const dayData =
          week.days.find((d) => d.day === dayInWeek || d.dayNumber === dayInWeek) ||
          week.days[dayInWeek - 1] ||
          week.days[0];
        if (dayData && dayData.meals && dayData.meals[mealType]) {
          return dayData.meals[mealType];
        }
      }
    }

    if (plan[mealType]) return plan[mealType];

    return {
      name: `${mealType.charAt(0).toUpperCase() + mealType.slice(1)} Dish`,
      calories: 400,
      protein: 20,
      carbs: 45,
      fats: 15,
      description: 'Healthy wholesome Indian balanced meal',
    };
  };

  const getMealTypesForDay = (day) => {
    return ['breakfast', 'lunch', 'dinner', 'snacks'];
  };

  const rawStartDate = dietData?.startDate || dietData?.planStartDate || user?.planStartDate;
  const planStartDate = useMemo(() => {
    return rawStartDate ? new Date(rawStartDate) : new Date();
  }, [rawStartDate]);

  const getDayCalendarDate = useCallback(
    (dayNumber) => {
      const base = new Date(planStartDate);
      base.setHours(0, 0, 0, 0);
      const d = new Date(base);
      d.setDate(base.getDate() + (dayNumber - 1));
      return d;
    },
    [planStartDate]
  );

  const getDayStatus = useCallback(
    (dayNumber) => {
      const dayDate = getDayCalendarDate(dayNumber);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const targetTime = dayDate.getTime();
      const todayTime = today.getTime();

      if (targetTime === todayTime) {
        return { status: 'today', date: dayDate };
      }
      if (targetTime > todayTime) {
        return { status: 'future', date: dayDate };
      }
      return { status: 'past', date: dayDate };
    },
    [getDayCalendarDate]
  );

  // The plan's day number for today, or null before it starts and after it ends.
  const todayNumber = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayNumber = Math.round((today - getDayCalendarDate(1)) / 86400000) + 1;
    return dayNumber >= 1 && dayNumber <= planDurationDays ? dayNumber : null;
  }, [getDayCalendarDate, planDurationDays]);

  const changeWeek = (week) => {
    setWeekDirection(Math.sign(week - selectedWeek));
    setSelectedWeek(week);
  };

  const scrollToToday = () => document.getElementById('today')?.scrollIntoView({ block: 'start' });

  const goToToday = () => {
    changeWeek(Math.ceil(todayNumber / 7));
    // Wait for the week to be on the page.
    requestAnimationFrame(() => requestAnimationFrame(scrollToToday));
  };

  // Open the plan on this week, and on today's meals when the link asks for them (/diet#today).
  const hasPlan = Boolean(dietData);
  useEffect(() => {
    if (!hasPlan || !todayNumber) return;
    setWeekDirection(0);
    setSelectedWeek(Math.ceil(todayNumber / 7));
    if (window.location.hash === '#today') requestAnimationFrame(() => requestAnimationFrame(scrollToToday));
  }, [hasPlan, todayNumber, planDurationDays]);

  const isMealCompleted = (day, mealType) => {
    return completedMeals.has(`day${day}-${mealType}`);
  };

  const isMealToggling = (day, mealType) => {
    return togglingMeals.has(`day${day}-${mealType}`);
  };

  const toggleMealComplete = async (day, mealType) => {
    const { status: dayStatus } = getDayStatus(day);
    if (dayStatus !== 'today') {
      // Interactivity gated: only today is markable
      return;
    }

    const key = `day${day}-${mealType}`;
    if (togglingMeals.has(key)) return;

    setTogglingMeals((prev) => new Set(prev).add(key));
    const wasCompleted = completedMeals.has(key);

    const isLastMealOfDay = getMealTypesForDay(day).every((mt) => mt === mealType || isMealCompleted(day, mt));
    if (!wasCompleted && isLastMealOfDay) setCelebration({ day, at: Date.now() });

    setCompletedMeals((prev) => {
      const s = new Set(prev);
      if (wasCompleted) s.delete(key);
      else s.add(key);
      try {
        localStorage.setItem(getMealsStorageKey(), JSON.stringify(Array.from(s)));
      } catch (e) {}
      return s;
    });

    try {
      const token = localStorage.getItem('token');
      const meal = getMealForDay(day, mealType);
      const res = await api.post(
        '/api/diet/toggle-meal',
        {
          key,
          mealId: mealType,
          mealType,
          mealName: meal?.name || '',
          calories: meal?.calories || 0,
          dayId: day,
          completed: !wasCompleted,
          clientDate: new Date().toISOString(),
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );

      const serverList = Array.isArray(res.data.completedMealsList)
        ? res.data.completedMealsList
        : Array.isArray(res.data.completedMeals)
        ? res.data.completedMeals
        : null;

      if (serverList) {
        syncCompletedMeals(serverList);
        setDietData((prev) => (prev ? { ...prev, completedMeals: serverList } : prev));
      }
    } catch (err) {
      console.warn('[DietPlan] Background sync for meal completion warning:', err.message);
    } finally {
      setTogglingMeals((prev) => {
        const s = new Set(prev);
        s.delete(key);
        return s;
      });
    }
  };

  const getDayProgress = (day) => {
    const mealTypes = getMealTypesForDay(day);
    if (mealTypes.length === 0) return 0;
    const done = mealTypes.filter((mt) => isMealCompleted(day, mt)).length;
    return (done / mealTypes.length) * 100;
  };

  const getOverallProgress = () => {
    if (planDurationDays === 0) return 0;
    let total = 0;
    let done = 0;
    for (let day = 1; day <= planDurationDays; day++) {
      const mealTypes = getMealTypesForDay(day);
      total += mealTypes.length;
      done += mealTypes.filter((mt) => isMealCompleted(day, mt)).length;
    }
    return total > 0 ? Math.round((done / total) * 100) : 0;
  };

  const getDaysCompleted = () => {
    let count = 0;
    for (let day = 1; day <= planDurationDays; day++) {
      if (getDayProgress(day) === 100) count++;
    }
    return count;
  };

  const handleReset = async () => {
    if (
      !window.confirm(
        'Are you sure you want to reset your meal progress? Your custom meal plan will remain intact.'
      )
    )
      return;
    setCompletedMeals(new Set());
    try {
      localStorage.removeItem(getMealsStorageKey());
    } catch (e) {}
    try {
      const res = await api.post('/api/diet/reset');
      if (res.data?.startDate) {
        setDietData((prev) =>
          prev ? { ...prev, startDate: res.data.startDate, planStartDate: res.data.startDate, completedMeals: [] } : prev
        );
      }
    } catch (err) {
      console.warn('[DietPlan] Reset background sync warning:', err.message);
    }
  };

  const totalWeeks = planDurationWeeks || Math.ceil(planDurationDays / 7);
  const weekDays = Array.from(
    { length: 7 },
    (_, i) => (selectedWeek - 1) * 7 + i + 1
  ).filter((d) => d <= planDurationDays);
  const overallProgress = getOverallProgress();
  const daysCompleted = getDaysCompleted();

  if (loading || generating) {
    return (
      <PageContainer className="py-8 lg:py-10">
        <ThaliLoader title={generating ? 'Making your meal plan' : 'Loading your meal plan'} className="py-10">
          {generating ? 'Choosing dishes and sizing them to your calories. This can take up to a minute.' : null}
        </ThaliLoader>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      </PageContainer>
    );
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <Card className="p-8 border-rose-500/30">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto mb-4">
            <RefreshCw className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            Unable to Load Plan
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
            {error}
          </p>
          <Button
            onClick={() => fetchDietPlan(true)}
            variant="primary"
            size="md"
            leftIcon={RefreshCw}
            className="w-full justify-center"
          >
            Retry Generation
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <PageContainer className="py-8 lg:py-10 space-y-8">
      <PageHeader
        title="Your meal plan"
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowDurationPicker(!showDurationPicker)}
              className="glass-panel px-4 py-2.5 rounded-2xl flex items-center gap-3 border border-slate-200/80 dark:border-white/10 hover:border-cyan-500/40 transition-colors cursor-pointer"
            >
              <div className="text-left">
                <span className="text-xs text-ink-soft block">
                  Duration
                </span>
                <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {durationUnit === 'days' && planDurationDays === 30
                    ? '30 Days'
                    : `${planDurationWeeks} Weeks`}
                </span>
              </div>
              <Settings className="w-4 h-4 text-slate-400" />
            </button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => fetchDietPlan(true)}
              leftIcon={Sparkles}
            >
              Regenerate
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              leftIcon={RotateCcw}
              className="text-xs"
            >
              Reset
            </Button>

            {/* Duration dropdown */}
            <AnimatePresence>
              {showDurationPicker && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-2 z-50 w-72 glass-panel dark:bg-slate-900/95 rounded-2xl p-4 shadow-2xl border border-slate-200 dark:border-white/10 space-y-2"
                >
                  <p className="text-sm font-bold text-ink mb-2">
                    Plan length
                  </p>
                  {DURATION_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      onClick={() => changeDuration(p)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                        planDurationWeeks === p.weeks && durationUnit === p.unit
                          ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                      }`}
                    >
                      <span>
                        {p.label}
                      </span>
                      <span className="text-[10px] text-slate-400">{p.days} days</span>
                    </button>
                  ))}

                  <div className="pt-2 border-t border-slate-200 dark:border-white/10 mt-2">
                    <span className="text-[11px] font-medium text-slate-500 block mb-1">
                      Another length, 1 to 90 days
                    </span>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="1"
                        max="90"
                        placeholder="e.g. 45"
                        value={customDaysInput}
                        onChange={(e) => setCustomDaysInput(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                      />
                      <Button size="sm" onClick={handleCustomDurationSubmit}>
                        Set
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        }
      >
        {planDurationDays} days of Indian meals, sized to{' '}
        {(dietData?.metrics?.targetCalories || 1800).toLocaleString('en-IN')} kcal a day.{' '}
        {dietData?.generationSource === 'gemini' ? 'Made with Gemini.' : 'Picked from our own list of dishes.'}
      </PageHeader>

      <StatStrip
        items={[
          {
            label: 'Plan done',
            value: <AnimatedCounter value={overallProgress} suffix="%" />,
            note: <ProgressBar value={overallProgress} label="Plan done" />,
          },
          { label: 'Full days', value: <AnimatedCounter value={daysCompleted} />, note: `of ${planDurationDays} days` },
          { label: 'Meals eaten', value: <AnimatedCounter value={completedMeals.size} />, note: `of ${planDurationDays * 4} meals` },
          {
            label: 'Daily target',
            value: <AnimatedCounter value={dietData?.metrics?.targetCalories || 1800} />,
            note: 'kcal a day',
          },
        ]}
      />

      {/* ─── WEEK SELECTOR BAR ─────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-ink">
            Week {selectedWeek} of {totalWeeks}
          </h2>
          <p className="text-base text-ink-soft">
            Days {(selectedWeek - 1) * 7 + 1} to {Math.min(selectedWeek * 7, planDurationDays)}
          </p>
        </div>
        <div className="flex items-center gap-3 min-w-0">
          {todayNumber && (
            <Button variant="secondary" size="sm" onClick={goToToday} className="shrink-0">
              Go to today
            </Button>
          )}
          <PillTabs
            label="Choose a week"
            value={selectedWeek}
            onChange={changeWeek}
            options={Array.from({ length: totalWeeks }, (_, i) => ({ value: i + 1, label: `Week ${i + 1}` }))}
          />
        </div>
      </div>

      {/* ─── DAILY MEALS LIST ──────────────────────────────────────────── */}
      <motion.div
        key={selectedWeek}
        initial={{ opacity: 0, x: weekDirection * 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: duration.base, ease: easeOut }}
        className="space-y-6"
      >
        {weekDays.map((day) => {
          const dayProgress = getDayProgress(day);
          const isFullyComplete = dayProgress === 100;
          const { status: dayStatus, date: dayCalendarDate } = getDayStatus(day);
          const isToday = dayStatus === 'today';
          const isFuture = dayStatus === 'future';
          const isPast = dayStatus === 'past';

          const formattedDate = dayCalendarDate.toLocaleDateString('en-IN', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
          });

          return (
            <div key={day} id={isToday ? 'today' : undefined} className="scroll-mt-20 lg:scroll-mt-6">
              <Card className={`overflow-hidden ${isToday ? 'ring-2 ring-accent' : ''}`}>
                {/* Day Header Banner */}
                <div
                  className={`p-5 sm:p-6 flex items-center justify-between ${
                    isFullyComplete
                      ? 'bg-emerald-500/10 border-b border-emerald-500/20'
                      : isFuture
                      ? 'bg-slate-100/30 dark:bg-slate-800/20 border-b border-slate-200/50 dark:border-white/5 opacity-85'
                      : 'bg-slate-100/60 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`relative w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm transition-colors ${
                        isFullyComplete
                          ? 'bg-emerald-500 text-white'
                          : isFuture
                          ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
                          : 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
                      }`}
                    >
                      <Sprinkle startedAt={celebration?.day === day && celebration.at} />
                      {isFullyComplete ? (
                        <AnimatedCheck checked size={20} />
                      ) : isFuture ? (
                        <Lock className="w-4 h-4" />
                      ) : (
                        day
                      )}
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>Day {day}</span>
                        <span className="text-sm font-medium text-ink-soft">{formattedDate}</span>
                        {isToday && (
                          <Badge variant="accent" size="sm">
                            Today
                          </Badge>
                        )}
                      </h3>
                      <p className="text-sm text-ink-soft">
                        {isToday
                          ? isFullyComplete
                            ? 'All four meals eaten'
                            : 'Tap a meal once you have eaten it'
                          : isFuture
                          ? 'You can mark these meals on the day'
                          : isFullyComplete
                          ? 'All four meals eaten'
                          : 'This day has passed'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {Math.round(dayProgress)}%
                    </span>
                    <div className="w-24 hidden sm:block">
                      <ProgressBar value={dayProgress} label={`Day ${day}, meals eaten`} trackClassName="bg-line" />
                    </div>
                  </div>
                </div>

                {/* 4 Meal Slots Grid */}
                <div className="p-4 sm:p-6 grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {getMealTypesForDay(day).map((mealType, slotIndex, slotList) => {
                    const meal = getMealForDay(day, mealType);
                    const isCompleted = isMealCompleted(day, mealType);
                    const isToggling = isMealToggling(day, mealType);
                    const dayResolved = resolvedMealImages[day] || {};
                    const excludeUrls = slotList
                      .slice(0, slotIndex)
                      .map((earlierSlot) => dayResolved[earlierSlot])
                      .filter(Boolean);
                    const explicitImage =
                      typeof meal?.image === 'string' && meal.image.trim().length > 0
                        ? meal.image.trim()
                        : '';

                    // Dynamic styling based on today vs future vs past
                    let cardClasses = 'group relative rounded-2xl overflow-hidden border transition-all ';
                    if (isFuture) {
                      cardClasses +=
                        'opacity-55 grayscale-[25%] bg-slate-50/50 dark:bg-slate-900/40 border-dashed border-slate-300 dark:border-white/10 cursor-not-allowed select-none';
                    } else if (isPast) {
                      cardClasses += isCompleted
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-500/30 cursor-default select-none'
                        : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200/70 dark:border-white/10 cursor-default select-none';
                    } else {
                      // isToday
                      cardClasses += isCompleted
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-500/40 ring-1 ring-emerald-500/30 cursor-pointer'
                        : 'bg-white dark:bg-slate-900/80 border-slate-200/80 dark:border-white/10 hover:border-cyan-500/40 shadow-sm cursor-pointer';
                    }

                    if (isToday) cardClasses += ' focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
                    if (isToggling) cardClasses += ' cursor-wait';

                    return (
                      <motion.div
                        key={mealType}
                        whileTap={isToday ? { scale: 0.97 } : undefined}
                        onClick={isToday ? () => toggleMealComplete(day, mealType) : undefined}
                        {...(isToday && {
                          role: 'button',
                          tabIndex: 0,
                          'aria-pressed': isCompleted,
                          'aria-label': `${mealType}: ${meal?.name}`,
                          onKeyDown: (e) => {
                            if (e.key !== 'Enter' && e.key !== ' ') return;
                            e.preventDefault();
                            toggleMealComplete(day, mealType);
                          },
                        })}
                        className={cardClasses}
                      >
                        {/* Food Image Container */}
                        <div className="relative aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-slate-800">
                          <MealCardImage
                            day={day}
                            mealName={meal?.name}
                            mealType={mealType}
                            explicitImage={explicitImage}
                            excludeUrls={excludeUrls}
                            onUrlResolved={handleMealImageResolved}
                            className={`w-full h-full object-cover transition-transform duration-500 ${
                              isToday ? 'group-hover:scale-105' : ''
                            } ${isCompleted ? 'saturate-75 opacity-70' : ''}`}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />

                          {/* Meal Type Pill */}
                          <div className="absolute top-2.5 left-2.5">
                            <span className="px-2.5 py-1 rounded-full bg-slate-950/70 backdrop-blur-md text-xs font-bold text-white flex items-center gap-1 border border-white/15">
                              <span className="capitalize">{mealType}</span>
                            </span>
                          </div>

                          {/* Completion Checkmark Badge */}
                          <div className="absolute top-2.5 right-2.5">
                            <motion.div
                              initial={false}
                              animate={{ scale: isCompleted ? [1, 1.28, 1] : 1 }}
                              transition={{ duration: 0.35, ease: easeOut }}
                              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                                isCompleted
                                  ? 'bg-emerald-500 text-white'
                                  : isFuture
                                  ? 'bg-slate-900/60 text-slate-500 border border-white/10'
                                  : 'bg-white/80 dark:bg-slate-900/80 backdrop-blur-md text-slate-400 group-hover:text-cyan-500 border border-slate-200 dark:border-white/20'
                              }`}
                            >
                              <AnimatedCheck checked={isCompleted} />
                            </motion.div>
                          </div>

                          {/* Calorie & Protein Chips */}
                          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center gap-1.5 text-xs font-bold text-white whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-md bg-slate-950/60 backdrop-blur-sm flex items-center gap-1">
                              <Flame className="w-3 h-3 text-amber-400" />
                              {meal?.calories || 400} kcal
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-950/60 backdrop-blur-sm flex items-center gap-1">
                              <Zap className="w-3 h-3 text-cyan-400" />
                              {meal?.protein || 20} g protein
                            </span>
                          </div>
                        </div>

                        {/* Meal Details */}
                        <div className="p-4 sm:p-5 space-y-2">
                          <h4
                            className={`text-base font-bold leading-snug ${
                              isCompleted ? 'text-ink-soft' : 'text-ink'
                            }`}
                          >
                            <span className="strike" data-done={isCompleted}>
                              {meal?.name}
                            </span>
                          </h4>

                          <div className="flex items-center justify-between text-sm text-ink-soft">
                            <span>{meal?.carbs || 45} g carbs</span>
                            <span
                              className={`font-semibold ${
                                isCompleted
                                  ? 'text-emerald-500'
                                  : isFuture
                                  ? 'text-amber-500/90 dark:text-amber-400/90'
                                  : isToday
                                  ? 'text-cyan-600 dark:text-cyan-400'
                                  : 'text-slate-400'
                              }`}
                            >
                              {isCompleted ? 'Eaten' : isToday ? 'Mark as eaten' : isPast ? 'Not marked' : ''}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </Card>
            </div>
          );
        })}
      </motion.div>

      {/* Click-away overlay for duration popup */}
      {showDurationPicker && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowDurationPicker(false)}
          aria-hidden="true"
        />
      )}
    </PageContainer>
  );
};

export default DietPlan;
