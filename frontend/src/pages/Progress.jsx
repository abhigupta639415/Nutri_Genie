import React, { useState, useEffect } from 'react';
import api from '../api';
import { useReducedMotion } from 'framer-motion';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Activity, Plus, Save, Edit3 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button, Card, Modal, EmptyState, AnimatedCounter, Skeleton } from '../components/ui';
import { PillTabs, ProgressBar, displayType } from '../components/motion';
import { PageContainer } from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import StatStrip from '../components/StatStrip';

// Custom Recharts Tooltip matching design system
const CustomChartTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const formattedDate = new Date(label).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });

    return (
      <div className="glass-panel dark:bg-slate-900/95 p-3 rounded-xl border border-slate-200 dark:border-white/10 shadow-xl text-xs space-y-1">
        <p className="font-bold text-slate-700 dark:text-slate-300 pb-1 border-b border-slate-200 dark:border-white/10">
          {formattedDate}
        </p>
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5" style={{ color: entry.color }}>
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="font-medium text-slate-600 dark:text-slate-400">{entry.name}:</span>
            </span>
            <span className="font-bold text-slate-900 dark:text-white">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

const Progress = () => {
  const { user, updateProfile } = useAuth();
  const [progressData, setProgressData] = useState(null);
  const [dietStats, setDietStats] = useState(null);
  const reduceMotion = useReducedMotion();
  const draw = (delay) => ({
    isAnimationActive: !reduceMotion,
    animationBegin: delay,
    animationDuration: 900,
    animationEasing: 'ease-out',
  });
  const [period, setPeriod] = useState('week');
  const [loading, setLoading] = useState(true);
  const [showLogForm, setShowLogForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [todayEntry, setTodayEntry] = useState(null);
  const [formData, setFormData] = useState({
    caloriesConsumed: '',
    caloriesBurned: '',
    weight: '',
    waterIntake: '',
    sleepHours: '',
    mood: 'okay',
  });

  useEffect(() => {
    fetchProgress();
  }, [period]);

  const fetchProgress = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

      const [progRes, dietRes] = await Promise.all([
        api.get(`/api/progress/summary?period=${period}`, { headers: authHeaders }),
        api.get('/api/diet/progress-stats', { headers: authHeaders }).catch((err) => {
          console.warn('Diet progress stats fetch warning:', err.message);
          return null;
        }),
      ]);
      setProgressData(progRes.data);
      if (dietRes && dietRes.data) {
        setDietStats(dietRes.data);
      } else if (progRes.data?.summary?.dietAdherence) {
        setDietStats(progRes.data.summary.dietAdherence);
      }

      if (progRes.data?.todayEntry) {
        const today = progRes.data.todayEntry;
        setTodayEntry(today);
        setFormData({
          caloriesConsumed: today.caloriesConsumed ?? '',
          caloriesBurned: today.caloriesBurned ?? '',
          weight: today.weight ?? '',
          waterIntake: today.waterIntake ?? '',
          sleepHours: today.sleepHours ?? '',
          mood: today.mood || 'okay',
        });
      } else {
        setTodayEntry(null);
        setFormData((prev) => ({
          ...prev,
          weight: user?.weight ? String(user.weight) : prev.weight || '',
        }));
      }
    } catch (error) {
      console.error('Error fetching progress:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmitProgress = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const token = localStorage.getItem('token');
      const newWeight = parseFloat(formData.weight);

      await api.post(
        '/api/progress',
        {
          caloriesConsumed: parseInt(formData.caloriesConsumed, 10) || 0,
          caloriesBurned: parseInt(formData.caloriesBurned, 10) || 0,
          weight: newWeight,
          waterIntake: parseFloat(formData.waterIntake) || 0,
          sleepHours: parseFloat(formData.sleepHours) || 0,
          mood: formData.mood,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // Atomically sync updated weight to AuthContext so Dashboard and all derived metrics update immediately
      if (!isNaN(newWeight) && newWeight > 0) {
        try {
          await updateProfile({ weight: newWeight });
          const userId = user?._id || user?.id;
          if (userId) {
            localStorage.setItem(`nutrigenie_weight_last_updated_${userId}`, new Date().toISOString());
          }
        } catch (profileErr) {
          console.warn('Failed to update user profile weight:', profileErr);
        }
      }

      setShowLogForm(false);
      await fetchProgress();
    } catch (error) {
      console.error('Error logging progress:', error);
      alert('Failed to log progress. Please verify inputs.');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !progressData) {
    return (
      <PageContainer className="py-8 lg:py-10 space-y-8">
        <div className="space-y-3">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-5 w-96" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-6 lg:gap-8">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </PageContainer>
    );
  }

  const hasChartData = progressData?.chartData && progressData.chartData.length > 0;

  return (
    <PageContainer className="py-8 lg:py-10 space-y-8">
      <PageHeader
        title="Your progress"
        actions={
          <>
            <PillTabs
              label="Choose a period"
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'week', label: 'Past 7 days' },
                { value: 'month', label: 'Past 30 days' },
              ]}
            />
            <Button variant="accent" size="md" onClick={() => setShowLogForm(true)} leftIcon={todayEntry ? Edit3 : Plus}>
              {todayEntry ? "Edit today's entry" : 'Log today'}
            </Button>
          </>
        }
      >
        Your weight, food, water and sleep over time.
      </PageHeader>

      {dietStats && dietStats.totalMeals > 0 && (
        <section className="rounded-2xl bg-[#14593B] text-white p-5 sm:p-8 grid md:grid-cols-[auto_1fr] gap-x-10 gap-y-4 items-center">
          <p className="text-5xl font-extrabold leading-none" style={displayType}>
            <AnimatedCounter value={dietStats.overallProgress || 0} suffix="%" />
          </p>
          <div>
            <h2 className="text-xl font-bold">of your meal plan eaten</h2>
            <p className="text-base text-white/85">
              {dietStats.completedMealsCount} of {dietStats.totalMeals} meals, {dietStats.completedDays} full{' '}
              {dietStats.completedDays === 1 ? 'day' : 'days'}
            </p>
            <ProgressBar
              value={dietStats.overallProgress}
              label="Meal plan eaten"
              className="mt-3 h-2.5"
              trackClassName="bg-white/20"
              barClassName="bg-turmeric"
            />
          </div>
        </section>
      )}

      {progressData?.summary && (
        <StatStrip
          items={[
            { label: 'Days logged', value: <AnimatedCounter value={progressData.summary.totalDays || 0} /> },
            { label: 'Eaten a day', value: <AnimatedCounter value={progressData.summary.averageCaloriesConsumed || 0} />, note: 'kcal, average' },
            { label: 'Burned a day', value: <AnimatedCounter value={progressData.summary.averageCaloriesBurned || 0} />, note: 'kcal, average' },
            {
              label: 'Weight change',
              value: (
                <AnimatedCounter
                  value={progressData.summary.weightChange || 0}
                  decimals={1}
                  prefix={progressData.summary.weightChange > 0 ? '+' : ''}
                  suffix=" kg"
                />
              ),
            },
            { label: 'Water a day', value: <AnimatedCounter value={progressData.summary.averageWaterIntake || 0} decimals={1} suffix=" L" /> },
            { label: 'Sleep a night', value: <AnimatedCounter value={progressData.summary.averageSleepHours || 0} decimals={1} suffix=" h" /> },
          ]}
        />
      )}

      {/* ─── CHARTS CENTERPIECE ────────────────────────────────────────── */}
      {hasChartData ? (
        <div className="space-y-4">
          {/* Weight Line Chart */}
          <Card className="p-6 sm:p-8">
            <h2 className="pb-4 text-2xl font-bold text-ink">Weight</h2>

            <div className="h-80 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progressData.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#73897D" opacity={0.3} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(d) =>
                      new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
                    }
                    stroke="#73897D"
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis stroke="#73897D" tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                  <Tooltip content={<CustomChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    name="Weight (kg)"
                    stroke="var(--color-accent)"
                    strokeWidth={3}
                    dot={{ r: 4, fill: 'var(--color-accent)' }}
                    activeDot={{ r: 7 }}
                    {...draw(0)}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Calorie Intake vs Burn Chart */}
          <Card className="p-6 sm:p-8">
            <h2 className="pb-4 text-2xl font-bold text-ink">Calories eaten and burned</h2>

            <div className="h-80 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={progressData.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#73897D" opacity={0.3} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(d) =>
                      new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
                    }
                    stroke="#73897D"
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis stroke="#73897D" tick={{ fontSize: 11 }} />
                  <Tooltip content={<CustomChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="caloriesConsumed"
                    name="Calories Consumed"
                    fill="#F5BE2E"
                    radius={[6, 6, 0, 0]}
                    {...draw(150)}
                  />
                  <Bar
                    dataKey="caloriesBurned"
                    name="Calories Burned"
                    fill="#2B8355"
                    radius={[6, 6, 0, 0]}
                    {...draw(300)}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Water & Sleep Side-by-Side */}
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="p-6 sm:p-8">
              <h2 className="pb-4 text-xl font-bold text-ink">Water, in litres</h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={progressData.chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#73897D" opacity={0.3} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(d) =>
                        new Date(d).toLocaleDateString('en-IN', { day: '2-digit' })
                      }
                      stroke="#73897D"
                      tick={{ fontSize: 10 }}
                    />
                    <YAxis stroke="#73897D" tick={{ fontSize: 10 }} />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="waterIntake"
                      name="Water (L)"
                      stroke="#2B8355"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                      {...draw(450)}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-6 sm:p-8">
              <h2 className="pb-4 text-xl font-bold text-ink">Sleep, in hours</h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={progressData.chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#73897D" opacity={0.3} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(d) =>
                        new Date(d).toLocaleDateString('en-IN', { day: '2-digit' })
                      }
                      stroke="#73897D"
                      tick={{ fontSize: 10 }}
                    />
                    <YAxis stroke="#73897D" tick={{ fontSize: 10 }} />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="sleepHours"
                      name="Sleep (hrs)"
                      stroke="#C23A70"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                      {...draw(600)}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Activity}
          title="Nothing logged yet"
          description="Log your weight, food, water and sleep for today and your charts start here."
          action={
            <Button variant="primary" size="md" onClick={() => setShowLogForm(true)} leftIcon={Plus}>
              Log today
            </Button>
          }
        />
      )}

      {/* ─── LOG PROGRESS MODAL ────────────────────────────────────────── */}
      <Modal
        isOpen={showLogForm}
        onClose={() => setShowLogForm(false)}
        title={todayEntry ? "Edit today's entry" : 'Log today'}
        description={todayEntry ? 'Change what you logged today.' : 'Fill in what you know. Only weight is needed.'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmitProgress} className="space-y-4 pt-2">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Weight (kg) *
              </label>
              <input
                type="number"
                step="0.1"
                name="weight"
                value={formData.weight}
                onChange={handleInputChange}
                required
                placeholder="e.g. 70.5"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Water Intake (Liters)
              </label>
              <input
                type="number"
                step="0.1"
                name="waterIntake"
                value={formData.waterIntake}
                onChange={handleInputChange}
                placeholder="e.g. 2.5"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Calories Consumed (kcal)
              </label>
              <input
                type="number"
                name="caloriesConsumed"
                value={formData.caloriesConsumed}
                onChange={handleInputChange}
                placeholder="e.g. 1850"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Calories Burned (Exercise)
              </label>
              <input
                type="number"
                name="caloriesBurned"
                value={formData.caloriesBurned}
                onChange={handleInputChange}
                placeholder="e.g. 350"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Sleep Duration (Hours)
              </label>
              <input
                type="number"
                step="0.5"
                name="sleepHours"
                value={formData.sleepHours}
                onChange={handleInputChange}
                placeholder="e.g. 7.5"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Today's Energy & Mood
              </label>
              <select
                name="mood"
                value={formData.mood}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="excellent">😄 High Energy & Great</option>
                <option value="good">😊 Good & On Track</option>
                <option value="okay">😐 Normal / Okay</option>
                <option value="tired">😴 Fatigued / Sore</option>
                <option value="stressed">😰 Stressed / Busy</option>
              </select>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-white/10">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => setShowLogForm(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={saving}
              leftIcon={Save}
            >
              {todayEntry ? 'Save changes' : 'Save entry'}
            </Button>
          </div>
        </form>
      </Modal>
    </PageContainer>
  );
};

export default Progress;
