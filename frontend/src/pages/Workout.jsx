import React, { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../api';
import { motion } from 'framer-motion';
import { Dumbbell, Heart, Flame, RefreshCw, Circle, Calendar, Clock, Zap, Check, Lock, Smile } from 'lucide-react';
import { fatLossWorkouts } from '../data/fatLossWorkouts';
import { muscleGainWorkouts } from '../data/muscleGainWorkouts';
import { stayFitWorkouts } from '../data/stayFitWorkouts';
import { useAuth } from '../context/AuthContext';
import { Button, Card, Badge, Skeleton } from '../components/ui';
import { AnimatedCheck, PillTabs, ProgressBar, Sprinkle, duration, easeOut } from '../components/motion';
import { PageContainer } from '../components/PageContainer';
import PageHeader from '../components/PageHeader';

const Workout = () => {
  const { user } = useAuth();
  const [selectedGoal, setSelectedGoal] = useState('fatLoss');
  const [selectedLevel, setSelectedLevel] = useState('beginner');
  const [workoutPlan, setWorkoutPlan] = useState([]);
  const [completedDays, setCompletedDays] = useState({});
  const [planKey, setPlanKey] = useState(0);
  const [serverStartDate, setServerStartDate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [togglingDay, setTogglingDay] = useState(null);

  // Synchronized multi-week plan duration
  const [planDurationWeeks, setPlanDurationWeeks] = useState(4);
  const [planDurationDays, setPlanDurationDays] = useState(28);
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [weekDirection, setWeekDirection] = useState(0); // -1 or 1, the side the next week slides in from
  const [celebration, setCelebration] = useState(null); // the day that was just marked as done

  const allWorkouts = useMemo(() => ({
    fatLoss: fatLossWorkouts,
    muscleGain: muscleGainWorkouts,
    stayFit: stayFitWorkouts,
  }), []);

  const goalOptions = [
    { value: 'fatLoss', label: 'Lose fat' },
    { value: 'muscleGain', label: 'Build muscle' },
    { value: 'stayFit', label: 'Stay fit' },
  ];

  const levelOptions = [
    { value: 'beginner', label: 'Beginner' },
    { value: 'intermediate', label: 'Intermediate' },
    { value: 'advanced', label: 'Advanced' },
  ];

  const typeBadges = {
    yoga: 'purple',
    cardio: 'warning',
    hiit: 'danger',
    strength: 'brand',
    rest: 'neutral',
  };

  const typeIcons = {
    yoga: Heart,
    cardio: Zap,
    hiit: Flame,
    strength: Dumbbell,
    rest: Calendar,
  };

  // Base plan anchor date
  const getPlanAnchorDate = useCallback(() => {
    if (serverStartDate) {
      const s = new Date(serverStartDate);
      s.setHours(0, 0, 0, 0);
      return s;
    }
    const raw = user?.planStartDate || user?.createdAt;
    const d = raw ? new Date(raw) : new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, [serverStartDate, user?.planStartDate, user?.createdAt]);

  // Determine calendar date and locked status for any absolute day (1..N)
  const getDayInfo = useCallback(
    (dayNum) => {
      const anchor = getPlanAnchorDate();
      const date = new Date(anchor);
      date.setDate(anchor.getDate() + (dayNum - 1));
      date.setHours(0, 0, 0, 0);

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      today.setHours(0, 0, 0, 0);

      const diffTime = date.getTime() - today.getTime();
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

      let status = 'past';
      if (diffDays === 0) status = 'today';
      else if (diffDays > 0) status = 'future';

      const isSunday = date.getDay() === 0;

      const formattedDate = date.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      });

      return {
        status,
        isLocked: status === 'future',
        isToday: status === 'today',
        isPast: status === 'past',
        isSunday,
        date,
        dateString: date.toISOString(),
        formattedDate,
      };
    },
    [getPlanAnchorDate]
  );

  // Storage key for user completed days cache
  const getStorageKey = useCallback(() => {
    const anchor = getPlanAnchorDate();
    const anchorStr = anchor.toISOString().split('T')[0];
    const userId = user?._id || user?.id || 'guest';
    return `workout_${userId}_${selectedGoal}_${selectedLevel}_${planDurationDays}_${anchorStr}_${planKey}`;
  }, [getPlanAnchorDate, user?._id, user?.id, selectedGoal, selectedLevel, planDurationDays, planKey]);

  // Client-side fallback generator matching backend logic
  const generateClientFallbackPlan = useCallback(
    (targetWeeks, targetDays, anchorDate) => {
      const routinesObj = allWorkouts[selectedGoal]?.[selectedLevel] || allWorkouts.fatLoss.beginner;
      // Filter active workouts (excluding any hardcoded day 7 rest from legacy files)
      const activeTemplates = routinesObj.filter((r) => !r.isRestDay && r.type !== 'rest');
      const templatesToUse = activeTemplates.length > 0 ? activeTemplates : routinesObj;

      const totalD = targetDays || targetWeeks * 7 || 28;
      const totalW = targetWeeks || Math.ceil(totalD / 7) || 4;
      const days = [];
      let routineIdx = 0;

      for (let i = 0; i < totalD; i++) {
        const dayNum = i + 1;
        const weekNum = Math.floor(i / 7) + 1;
        const d = new Date(anchorDate);
        d.setDate(anchorDate.getDate() + i);
        d.setHours(0, 0, 0, 0);

        const isSunday = d.getDay() === 0;

        if (isSunday) {
          days.push({
            day: dayNum,
            week: weekNum,
            date: d,
            name: 'Active Recovery & Rest',
            type: 'rest',
            isRestDay: true,
            duration: '0 min',
            caloriesBurned: 0,
            exercises: [],
          });
        } else {
          const tpl = templatesToUse[routineIdx % templatesToUse.length];
          routineIdx++;
          days.push({
            day: dayNum,
            week: weekNum,
            date: d,
            name: tpl.name,
            type: tpl.type || 'strength',
            isRestDay: false,
            duration: tpl.duration || '40 min',
            caloriesBurned: tpl.caloriesBurned || 280,
            exercises: tpl.exercises || [],
          });
        }
      }

      return { days, totalWeeks: totalW, totalDays: totalD };
    },
    [allWorkouts, selectedGoal, selectedLevel]
  );

  // Fetch plan from backend with sync to diet plan duration
  const loadPlan = useCallback(async () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

    // Check stored duration preset from diet plan if available
    const userId = user?._id || user?.id || 'guest';
    const storedDurationDays = localStorage.getItem(`nutrigenie_plan_duration_${userId}`);
    const durationParam = storedDurationDays ? `&days=${storedDurationDays}` : '';

    try {
      const res = await api.get(
        `/api/workout/plan?goal=${selectedGoal}&level=${selectedLevel}${durationParam}`,
        { headers: authHeaders }
      );

      if (res.data?.days && res.data.days.length > 0) {
        setWorkoutPlan(res.data.days);
        if (res.data.planDurationWeeks) setPlanDurationWeeks(res.data.planDurationWeeks);
        if (res.data.planDurationDays) setPlanDurationDays(res.data.planDurationDays);
        if (res.data.startDate) setServerStartDate(res.data.startDate);
      } else {
        throw new Error('No workout days returned from server');
      }
    } catch (err) {
      console.warn('Backend plan fetch failed, generating client fallback:', err.message);
      const anchor = getPlanAnchorDate();
      const fallbackDays = parseInt(storedDurationDays, 10) || user?.planDurationDays || 28;
      const fallbackWeeks = Math.ceil(fallbackDays / 7) || 4;
      const generated = generateClientFallbackPlan(fallbackWeeks, fallbackDays, anchor);
      setWorkoutPlan(generated.days);
      setPlanDurationWeeks(generated.totalWeeks);
      setPlanDurationDays(generated.totalDays);
    } finally {
      setLoading(false);
    }
  }, [selectedGoal, selectedLevel, user, getPlanAnchorDate, generateClientFallbackPlan]);

  // Sync week completion status and set active week
  const syncStatus = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await api.get('/api/workout/week-status', {
        headers: authHeaders,
      });

      if (res.data?.startDate || res.data?.planStartDate) {
        setServerStartDate(res.data.startDate || res.data.planStartDate);
      }
      if (res.data?.planDurationWeeks) {
        setPlanDurationWeeks(res.data.planDurationWeeks);
      }
      if (res.data?.planDurationDays) {
        setPlanDurationDays(res.data.planDurationDays);
      }
      if (res.data?.currentWeek) {
        setSelectedWeek((prev) => (prev === 1 ? res.data.currentWeek : prev));
      }
      if (res.data?.completedDays) {
        setCompletedDays((prev) => {
          const merged = { ...prev, ...res.data.completedDays };
          try {
            const key = getStorageKey();
            localStorage.setItem(key, JSON.stringify(merged));
          } catch (e) {}
          return merged;
        });
      }
    } catch (err) {
      console.warn('Could not sync workout status with server:', err.message);
    }
  }, [getStorageKey]);

  // Initial load and reaction to goal/level changes
  useEffect(() => {
    try {
      const key = getStorageKey();
      const saved = localStorage.getItem(key);
      if (saved) setCompletedDays(JSON.parse(saved));
    } catch (e) {}

    loadPlan();
    syncStatus();
  }, [loadPlan, syncStatus, getStorageKey]);

  // Toggle day completion
  const toggleDayCompletion = async (dayNum) => {
    const dayInfo = getDayInfo(dayNum);
    if (dayInfo.isLocked) return;

    if (togglingDay === dayNum) return;
    setTogglingDay(dayNum);

    const wasCompleted = !!completedDays[dayNum];
    const newCompleted = !wasCompleted;
    if (newCompleted) setCelebration({ day: dayNum, at: Date.now() });

    const updated = {
      ...completedDays,
      [dayNum]: newCompleted,
    };
    setCompletedDays(updated);
    const storageKey = getStorageKey();
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch (e) {}

    const targetDayData = workoutPlan.find((w) => w.day === dayNum);
    const workoutPayload = {
      name: targetDayData?.name || `Day ${dayNum} Workout`,
      type: targetDayData?.type || 'strength',
      duration: targetDayData?.duration || '40 min',
      caloriesBurned: targetDayData?.caloriesBurned || 280,
    };

    try {
      const token = localStorage.getItem('token');
      const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};
      await api.post(
        '/api/workout/toggle',
        {
          day: dayNum,
          date: dayInfo.dateString,
          completed: newCompleted,
          workout: workoutPayload,
        },
        { headers: authHeaders }
      );
    } catch (err) {
      console.error('Failed to sync workout toggle with backend:', err);
      // Rollback on server error
      const rollback = {
        ...completedDays,
        [dayNum]: wasCompleted,
      };
      setCompletedDays(rollback);
      try {
        localStorage.setItem(storageKey, JSON.stringify(rollback));
      } catch (e) {}
    } finally {
      setTogglingDay(null);
    }
  };

  // Reset cycle to Day 1 starting today
  const regeneratePlan = async () => {
    setPlanKey((prev) => prev + 1);
    setCompletedDays({});
    setSelectedWeek(1);
    try {
      const storageKey = getStorageKey();
      localStorage.removeItem(storageKey);
    } catch (e) {}

    try {
      const token = localStorage.getItem('token');
      const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await api.post(
        '/api/workout/reset',
        {},
        { headers: authHeaders }
      );
      if (res.data?.planStartDate) {
        setServerStartDate(res.data.planStartDate);
      }
    } catch (err) {
      console.warn('Could not reset workout cycle on backend:', err.message);
    }

    await loadPlan();
  };

  const changeWeek = (week) => {
    setWeekDirection(Math.sign(week - selectedWeek));
    setSelectedWeek(week);
  };

  // Compute total weeks
  const totalWeeks = useMemo(() => {
    return planDurationWeeks || Math.ceil(planDurationDays / 7) || 4;
  }, [planDurationWeeks, planDurationDays]);

  // Days in current selected week
  const currentWeekDays = useMemo(() => {
    if (!workoutPlan || workoutPlan.length === 0) return [];
    const startDay = (selectedWeek - 1) * 7 + 1;
    const endDay = Math.min(selectedWeek * 7, planDurationDays);
    return workoutPlan.filter((d) => d.day >= startDay && d.day <= endDay);
  }, [workoutPlan, selectedWeek, planDurationDays]);

  // Completed days in current selected week
  const weekCompletedCount = useMemo(() => {
    return currentWeekDays.filter((d) => completedDays[d.day]).length;
  }, [currentWeekDays, completedDays]);

  // Overall completed count across entire multi-week plan
  const overallCompletedCount = useMemo(() => {
    return Object.values(completedDays).filter(Boolean).length;
  }, [completedDays]);

  const weekCompletionPercentage = useMemo(() => {
    if (currentWeekDays.length === 0) return 0;
    return Math.round((weekCompletedCount / currentWeekDays.length) * 100);
  }, [weekCompletedCount, currentWeekDays.length]);

  return (
    <PageContainer className="py-8 lg:py-10 space-y-8">
      <PageHeader
        title="Your workouts"
        actions={
          <Button variant="secondary" size="md" onClick={regeneratePlan} leftIcon={RefreshCw}>
            Start again from day 1
          </Button>
        }
      >
        {planDurationWeeks} weeks, the same length as your meal plan. Sundays are for rest.
      </PageHeader>

      <div className="flex flex-wrap gap-x-10 gap-y-5">
        <div>
          <p className="mb-2 text-base font-bold text-ink">Goal</p>
          <PillTabs label="Goal" options={goalOptions} value={selectedGoal} onChange={setSelectedGoal} />
        </div>
        <div>
          <p className="mb-2 text-base font-bold text-ink">Level</p>
          <PillTabs label="Level" options={levelOptions} value={selectedLevel} onChange={setSelectedLevel} />
        </div>
      </div>

      {/* ─── THIS WEEK ─────────────────────────────────────────────────── */}
      <Card className="p-5 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink">
              Week {selectedWeek} of {totalWeeks}
            </h2>
            <p className="text-base text-ink-soft">
              {weekCompletedCount} of {currentWeekDays.length} days done this week, {overallCompletedCount} of{' '}
              {planDurationDays} in all
            </p>
          </div>
          <PillTabs
            label="Choose a week"
            value={selectedWeek}
            onChange={changeWeek}
            options={Array.from({ length: totalWeeks }, (_, i) => ({ value: i + 1, label: `Week ${i + 1}` }))}
          />
        </div>

        <ProgressBar value={weekCompletionPercentage} label={`Week ${selectedWeek}, days done`} className="h-2.5" />

        {/* Selected Week's Day Pills */}
        <div className="grid grid-cols-7 gap-2 pt-2">
          {currentWeekDays.map((day) => {
            const isDone = completedDays[day.day];
            const dayInfo = getDayInfo(day.day);
            const isRest = day.isRestDay || day.type === 'rest' || dayInfo.isSunday;

            return (
              <button
                key={day.day}
                type="button"
                disabled={dayInfo.isLocked}
                onClick={() => !dayInfo.isLocked && toggleDayCompletion(day.day)}
                title={
                  dayInfo.isLocked
                    ? `Locked (Unlocks on ${dayInfo.formattedDate})`
                    : dayInfo.isToday
                    ? `Today (${dayInfo.formattedDate}) - Click to toggle`
                    : isRest
                    ? `Sunday Rest (${dayInfo.formattedDate})`
                    : `${dayInfo.formattedDate} - Click to toggle`
                }
                className={`py-2 px-1 rounded-xl text-center text-xs font-bold transition-all border ${
                  dayInfo.isLocked
                    ? 'bg-slate-100/40 dark:bg-slate-800/30 border-dashed border-slate-200 dark:border-white/5 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60'
                    : isDone
                    ? 'bg-emerald-500 text-white border-emerald-400 shadow-sm shadow-emerald-500/30'
                    : dayInfo.isToday
                    ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/50 hover:bg-cyan-500/25'
                    : isRest
                    ? 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/30 hover:bg-teal-500/20'
                    : 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:border-cyan-500/40'
                }`}
              >
                <span>D{day.day}</span>
                {isDone ? (
                  <AnimatedCheck checked size={14} className="mx-auto mt-0.5" />
                ) : dayInfo.isLocked ? (
                  <Lock className="w-3 h-3 mx-auto mt-0.5 text-slate-400 dark:text-slate-500" />
                ) : isRest ? (
                  <span className="block text-[8px] font-black uppercase text-teal-600 dark:text-teal-400 mt-0.5">
                    Rest
                  </span>
                ) : dayInfo.isToday ? (
                  <span className="block text-[9px] font-black uppercase text-cyan-600 dark:text-cyan-400 mt-0.5">
                    Today
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </Card>

      {/* ─── LOADING STATE ─────────────────────────────────────────────── */}
      {loading && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-2xl" />
          ))}
        </div>
      )}

      {/* ─── WORKOUT CARDS FOR SELECTED WEEK ───────────────────────────── */}
      {!loading && (
        <motion.div
          key={selectedWeek}
          initial={{ opacity: 0, x: weekDirection * 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: duration.base, ease: easeOut }}
          className="grid md:grid-cols-2 xl:grid-cols-3 gap-4"
        >
          {currentWeekDays.map((day) => {
            const isCompleted = completedDays[day.day];
            const dayInfo = getDayInfo(day.day);
            const isRest = day.isRestDay || day.type === 'rest' || dayInfo.isSunday;
            const TypeIcon = isRest ? Calendar : typeIcons[day.type] || Dumbbell;

            // ─── REST DAY CARD ─────────────────────────────────────────────
            if (isRest) {
              return (
                <div key={day.day}>
                  <Card
                    className={`h-full flex flex-col justify-between overflow-hidden border transition-all ${
                      dayInfo.isLocked
                        ? 'opacity-65 bg-slate-50/50 dark:bg-slate-900/30 border-dashed border-slate-300 dark:border-white/10 select-none'
                        : isCompleted
                        ? 'border-emerald-500/40 ring-1 ring-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/15'
                        : dayInfo.isToday
                        ? 'border-teal-500/50 ring-1 ring-teal-500/30 bg-teal-50/20 dark:bg-teal-950/10 shadow-md shadow-teal-500/5'
                        : 'border-teal-500/20 dark:border-teal-500/15 bg-teal-50/10 dark:bg-teal-950/5 hover:border-teal-500/40'
                    }`}
                  >
                    <div>
                      {/* Day Header Banner */}
                      <div className="p-6 pb-5 border-b border-slate-200/80 dark:border-white/10 flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              dayInfo.isLocked
                                ? 'bg-slate-200/60 dark:bg-slate-800 text-slate-400'
                                : 'bg-teal-500/10 text-teal-600 dark:text-teal-400'
                            }`}
                          >
                            {dayInfo.isLocked ? (
                              <Lock className="w-5 h-5 text-slate-400" />
                            ) : (
                              <Smile className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-ink-soft">
                                Day {day.day}, {dayInfo.formattedDate}
                              </span>
                              {dayInfo.isToday && (
                                <Badge variant="brand" size="sm">
                                  Today
                                </Badge>
                              )}
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight mt-0.5">
                              Rest day
                            </h3>
                          </div>
                        </div>

                        {dayInfo.isLocked ? (
                          <div
                            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-slate-400 cursor-not-allowed shrink-0"
                            title={`Unlocks on ${dayInfo.formattedDate}`}
                          >
                            <Lock className="w-5 h-5" />
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleDayCompletion(day.day)}
                            aria-label={
                              isCompleted
                                ? `Mark Day ${day.day} incomplete`
                                : `Mark Day ${day.day} complete`
                            }
                            className={`relative p-2 rounded-xl transition-colors shrink-0 ${
                              isCompleted
                                ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-teal-500'
                            }`}
                          >
                            <Sprinkle startedAt={celebration?.day === day.day && celebration.at} />
                            <span className="grid place-items-center w-5 h-5 rounded-full border-2 border-current">
                              <AnimatedCheck checked={Boolean(isCompleted)} size={14} strokeWidth={4} />
                            </span>
                          </button>
                        )}
                      </div>

                      {/* Day Meta */}
                      <div className="p-6">
                        <p className="text-base text-ink leading-snug">
                          No lifting today. Muscles repair and grow while you rest.
                        </p>
                        <ul className="mt-4 text-base text-ink-soft">
                          {['Drink 2.5 to 3 litres of water', 'Take an easy 20 minute walk if you like', 'Stretch and breathe slowly', 'Aim for 8 hours of sleep'].map(
                            (tip) => (
                              <li key={tip} className="py-2.5 border-t border-line leading-snug">
                                {tip}
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    </div>

                    {/* Footer Status */}
                    <div className="p-6 pt-0">
                      {dayInfo.isLocked ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={true}
                          leftIcon={Lock}
                          className="w-full justify-center text-xs font-bold opacity-60 cursor-not-allowed border-slate-300 dark:border-white/10 text-slate-400"
                        >
                          Opens on {dayInfo.formattedDate}
                        </Button>
                      ) : (
                        <Button
                          variant={isCompleted ? 'accent' : 'outline'}
                          size="sm"
                          onClick={() => toggleDayCompletion(day.day)}
                          leftIcon={isCompleted ? Check : Heart}
                          className="w-full justify-center text-xs font-bold"
                        >
                          {isCompleted
                            ? 'Rested'
                            : dayInfo.isToday
                            ? "Mark today's rest"
                            : 'Mark as rested'}
                        </Button>
                      )}
                    </div>
                  </Card>
                </div>
              );
            }

            // ─── ACTIVE TRAINING DAY CARD ──────────────────────────────────
            return (
              <div key={day.day}>
                <Card
                  className={`h-full flex flex-col justify-between overflow-hidden border transition-all ${
                    dayInfo.isLocked
                      ? 'opacity-65 bg-slate-50/50 dark:bg-slate-900/30 border-dashed border-slate-300 dark:border-white/10 select-none'
                      : isCompleted
                      ? 'border-emerald-500/40 ring-1 ring-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/15'
                      : dayInfo.isToday
                      ? 'border-cyan-500/50 ring-1 ring-cyan-500/30 hover:border-cyan-500 shadow-md shadow-cyan-500/5'
                      : 'hover:border-cyan-500/40'
                  }`}
                >
                  <div>
                    {/* Day Header Banner */}
                    <div className="p-6 pb-5 border-b border-slate-200/80 dark:border-white/10 flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            dayInfo.isLocked
                              ? 'bg-slate-200/60 dark:bg-slate-800 text-slate-400'
                              : 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400'
                          }`}
                        >
                          {dayInfo.isLocked ? (
                            <Lock className="w-5 h-5 text-slate-400" />
                          ) : (
                            <TypeIcon className="w-5 h-5" />
                          )}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-ink-soft">
                              Day {day.day}, {dayInfo.formattedDate}
                            </span>
                            <Badge
                              variant={
                                dayInfo.isLocked ? 'neutral' : typeBadges[day.type] || 'brand'
                              }
                              size="sm"
                            >
                              <span className={day.type === 'hiit' ? 'uppercase' : 'capitalize'}>{day.type}</span>
                            </Badge>
                            {dayInfo.isToday && (
                              <Badge variant="brand" size="sm">
                                Today
                              </Badge>
                            )}
                          </div>
                          <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight mt-0.5">
                            {day.name}
                          </h3>
                        </div>
                      </div>

                      {dayInfo.isLocked ? (
                        <div
                          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-slate-400 cursor-not-allowed shrink-0"
                          title={`Unlocks on ${dayInfo.formattedDate}`}
                        >
                          <Lock className="w-5 h-5" />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleDayCompletion(day.day)}
                          aria-label={
                            isCompleted
                              ? `Mark Day ${day.day} incomplete`
                              : `Mark Day ${day.day} complete`
                          }
                          className={`relative p-2 rounded-xl transition-colors shrink-0 ${
                            isCompleted
                              ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-cyan-500'
                          }`}
                        >
                          <Sprinkle startedAt={celebration?.day === day.day && celebration.at} />
                          <span className="grid place-items-center w-5 h-5 rounded-full border-2 border-current">
                            <AnimatedCheck checked={Boolean(isCompleted)} size={14} strokeWidth={4} />
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Day Meta */}
                    <div className="px-6 py-3 bg-slate-100/60 dark:bg-slate-800/40 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1.5 font-medium">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {day.duration || '40 min'}
                      </span>
                      <span className="flex items-center gap-1.5 font-medium">
                        <Flame className="w-3.5 h-3.5 text-amber-500" />
                        ~{day.caloriesBurned || 280} kcal
                      </span>
                    </div>

                    {/* Exercise List */}
                    <div className="p-6 space-y-3.5">
                      {day.exercises?.map((ex, exIdx) => (
                        <div
                          key={exIdx}
                          className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-white/5 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-3 text-sm font-bold text-ink">
                            <span>{ex.name}</span>
                            <span className="shrink-0 text-accent tabular-nums">
                              {ex.sets && ex.reps && ex.sets !== '-'
                                ? `${ex.sets} × ${ex.reps}`
                                : ex.duration || 'Full Set'}
                            </span>
                          </div>
                          {ex.notes && (
                            <p className="text-sm text-ink-soft leading-snug">
                              {ex.notes}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Footer Status */}
                  <div className="p-6 pt-0">
                    {dayInfo.isLocked ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={true}
                        leftIcon={Lock}
                        className="w-full justify-center text-xs font-bold opacity-60 cursor-not-allowed border-slate-300 dark:border-white/10 text-slate-400"
                      >
                        Opens on {dayInfo.formattedDate}
                      </Button>
                    ) : (
                      <Button
                        variant={isCompleted ? 'accent' : dayInfo.isToday ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => toggleDayCompletion(day.day)}
                        leftIcon={isCompleted ? Check : Circle}
                        className="w-full justify-center text-xs font-bold"
                      >
                        {isCompleted
                          ? 'Done'
                          : dayInfo.isToday
                          ? "Mark today's workout as done"
                          : 'Mark as done'}
                      </Button>
                    )}
                  </div>
                </Card>
              </div>
            );
          })}
        </motion.div>
      )}
    </PageContainer>
  );
};

export default Workout;
