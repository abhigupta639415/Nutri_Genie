import React, { useState, useEffect } from 'react';
import api from '../api';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, Edit2, Calendar, CheckSquare, Repeat } from 'lucide-react';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { DateInput } from '@astryxdesign/core/DateInput';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { IconButton } from '@astryxdesign/core/IconButton';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { AnimatedCounter } from '../components/ui';
import { PageContainer } from '../components/PageContainer';

const categoryConfig = {
  workout: { name: 'Workout', badge: 'cyan', emoji: '🏋️' },
  meal: { name: 'Meal', badge: 'green', emoji: '🥗' },
  water: { name: 'Water', badge: 'blue', emoji: '💦' },
  sleep: { name: 'Sleep', badge: 'purple', emoji: '🛌' },
  habit: { name: 'Habit', badge: 'orange', emoji: '✨' },
  other: { name: 'Other', badge: 'neutral', emoji: '📋' },
};

const priorityConfig = {
  low: { badge: 'green', label: 'Low', emoji: '🟢' },
  medium: { badge: 'yellow', label: 'Medium', emoji: '🟡' },
  high: { badge: 'red', label: 'High', emoji: '🔴' },
};

const categoryOptions = Object.entries(categoryConfig).map(([value, c]) => ({
  value,
  label: `${c.emoji} ${c.name}`,
}));

const priorityOptions = Object.entries(priorityConfig).map(([value, p]) => ({
  value,
  label: `${p.emoji} ${p.label}`,
}));

const recurringOptions = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

const emptyTodo = {
  title: '',
  description: '',
  category: 'other',
  priority: 'medium',
  dueDate: '',
  recurring: false,
  recurringType: 'daily',
  icon: '✓',
};

// Shared by the "add" and "edit" dialogs.
const TaskForm = ({ initialTodo, submitLabel, onSubmit, onCancel }) => {
  const [form, setForm] = useState(initialTodo);
  const [titleError, setTitleError] = useState(false);
  const [saving, setSaving] = useState(false);
  const update = (changes) => setForm((prev) => ({ ...prev, ...changes }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!form.title.trim()) {
      setTitleError(true);
      return;
    }
    setSaving(true);
    await onSubmit(form);
    setSaving(false);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-4">
      <TextInput
        label="Task title"
        isRequired
        hasAutoFocus
        width="100%"
        value={form.title}
        onChange={(title) => {
          update({ title });
          setTitleError(false);
        }}
        placeholder="e.g. Drink 3 Liters of Water"
        status={titleError ? { type: 'error', message: 'Enter a task title' } : undefined}
      />

      <TextArea
        label="Description"
        isOptional
        width="100%"
        rows={2}
        value={form.description || ''}
        onChange={(description) => update({ description })}
        placeholder="Add details, target weights, or meal prep notes..."
      />

      <div className="grid grid-cols-2 gap-3">
        <Selector
          label="Category"
          width="100%"
          options={categoryOptions}
          value={form.category}
          onChange={(category) => update({ category })}
        />
        <Selector
          label="Priority"
          width="100%"
          options={priorityOptions}
          value={form.priority}
          onChange={(priority) => update({ priority })}
        />
      </div>

      <DateInput
        label="Due date"
        isOptional
        hasClear
        width="100%"
        value={form.dueDate ? form.dueDate.slice(0, 10) : undefined}
        // null (not undefined) so that clearing the date reaches the server
        onChange={(dueDate) => update({ dueDate: dueDate || null })}
      />

      <div className="flex flex-wrap items-center gap-4 min-h-[2.25rem]">
        <CheckboxInput
          label="Repeat this task"
          value={Boolean(form.recurring)}
          onChange={(recurring) => update({ recurring })}
        />
        {form.recurring && (
          <Selector
            label="Repeat frequency"
            isLabelHidden
            options={recurringOptions}
            value={form.recurringType}
            onChange={(recurringType) => update({ recurringType })}
          />
        )}
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button label="Cancel" variant="ghost" onClick={onCancel} />
        <Button label={submitLabel} type="submit" variant="primary" isLoading={saving} />
      </div>
    </form>
  );
};

const Todos = () => {
  const [todos, setTodos] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterCompleted, setFilterCompleted] = useState('all');
  const [editingTodo, setEditingTodo] = useState(null);

  const [deletingTodo, setDeletingTodo] = useState(null);

  useEffect(() => {
    fetchTodos();
    fetchStats();
  }, [filterCategory, filterCompleted]);

  const fetchTodos = async () => {
    try {
      let url = '/api/todos?';
      if (filterCompleted !== 'all') {
        url += `completed=${filterCompleted === 'completed'}&`;
      }
      if (filterCategory !== 'all') {
        url += `category=${filterCategory}`;
      }

      const response = await api.get(url);
      setTodos(response.data);
    } catch (error) {
      console.error('Error fetching todos:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/api/todos/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleAddTodo = async (todo) => {
    try {
      await api.post('/api/todos', todo);
      setShowAddModal(false);
      fetchTodos();
      fetchStats();
    } catch (error) {
      console.error('Error adding todo:', error);
    }
  };

  const handleToggleTodo = async (id) => {
    try {
      await api.patch(`/api/todos/${id}/toggle`);
      fetchTodos();
      fetchStats();
    } catch (error) {
      console.error('Error toggling todo:', error);
    }
  };

  const handleDeleteTodo = async () => {
    const { _id } = deletingTodo;
    setDeletingTodo(null);
    try {
      await api.delete(`/api/todos/${_id}`);
      fetchTodos();
      fetchStats();
    } catch (error) {
      console.error('Error deleting todo:', error);
    }
  };

  const handleEditTodo = async (todo) => {
    try {
      await api.put(`/api/todos/${todo._id}`, todo);
      setEditingTodo(null);
      fetchTodos();
      fetchStats();
    } catch (error) {
      console.error('Error updating todo:', error);
    }
  };

  const todosExist = Boolean(stats?.total);

  return (
    <PageContainer className="py-10 sm:py-12 lg:py-16 space-y-10 sm:space-y-12">
      {/* ─── HEADER ────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Badge variant="cyan" label="Habits & Disciplines" />
            <span className="text-xs text-slate-400">• Daily Accountability</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
            Daily Fitness Tasks ✅
          </h1>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1.5">
            Manage hydration, meal logging, workout splits, and recovery routines.
          </p>
        </div>

        <Button
          label="Add New Task"
          variant="primary"
          size="lg"
          icon={<Plus size={18} />}
          onClick={() => setShowAddModal(true)}
          className="self-start sm:self-auto"
        />
      </div>

      {/* ─── STATS SUMMARY CARDS ───────────────────────────────────────── */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          <Card padding={6} className="text-center">
            <span className="text-xs text-slate-400 font-semibold block mb-1">Total Tasks</span>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              <AnimatedCounter value={stats.total || 0} />
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-1">All active items</p>
          </Card>

          <Card padding={6} className="text-center">
            <span className="text-xs text-slate-400 font-semibold block mb-1">Completed</span>
            <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
              <AnimatedCounter value={stats.completed || 0} />
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-1">Successfully marked</p>
          </Card>

          <Card padding={6} className="text-center">
            <span className="text-xs text-slate-400 font-semibold block mb-1">Pending</span>
            <div className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400">
              <AnimatedCounter value={stats.pending || 0} />
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-1">To do today</p>
          </Card>

          <Card padding={6} className="text-center">
            <span className="text-xs text-slate-400 font-semibold block mb-1">Completion Rate</span>
            <div className="text-2xl sm:text-3xl font-black text-cyan-600 dark:text-cyan-400">
              <AnimatedCounter
                value={stats.total ? Math.round((stats.completed / stats.total) * 100) : 0}
                suffix="%"
              />
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-1">Habit score</p>
          </Card>
        </div>
      )}

      {/* ─── CATEGORY & STATUS FILTERS ─────────────────────────────────── */}
      <Card padding={5}>
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <SegmentedControl
              label="Filter by category"
              value={filterCategory}
              onChange={setFilterCategory}
              className="w-max max-w-none"
            >
              <SegmentedControlItem value="all" label="All" />
              {categoryOptions.map((option) => (
                <SegmentedControlItem key={option.value} value={option.value} label={option.label} />
              ))}
            </SegmentedControl>
          </div>

          <SegmentedControl
            label="Filter by status"
            value={filterCompleted}
            onChange={setFilterCompleted}
          >
            <SegmentedControlItem value="all" label="All" />
            <SegmentedControlItem value="pending" label="Pending" />
            <SegmentedControlItem value="completed" label="Completed" />
          </SegmentedControl>
        </div>
      </Card>

      {/* ─── TASK LIST ─────────────────────────────────────────────────── */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} index={i} height={80} />
          ))}
        </div>
      ) : todos.length === 0 ? (
        <EmptyState
          icon={<CheckSquare size={32} />}
          title="No Tasks Found"
          headingLevel={2}
          description={
            filterCategory !== 'all' || filterCompleted !== 'all'
              ? 'No tasks match your active filters. Try clearing filters or creating a new task.'
              : 'You have no daily tasks yet. Stay disciplined by adding hydration, workout, or nutrition habits.'
          }
          actions={
            <Button
              label={todosExist ? 'Add a Task' : 'Add Your First Task'}
              variant="primary"
              icon={<Plus size={16} />}
              onClick={() => setShowAddModal(true)}
            />
          }
        />
      ) : (
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {todos.map((todo) => {
              const cat = categoryConfig[todo.category] || categoryConfig.other;
              const prio = priorityConfig[todo.priority] || priorityConfig.medium;

              return (
                <motion.div
                  key={todo._id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card padding={5} className={todo.completed ? 'opacity-70' : ''}>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5 flex-1 min-w-0">
                        <CheckboxInput
                          label={`Mark "${todo.title}" as done`}
                          isLabelHidden
                          value={todo.completed}
                          onChange={() => handleToggleTodo(todo._id)}
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span
                              className={`text-sm sm:text-base font-bold leading-tight ${
                                todo.completed
                                  ? 'line-through text-slate-500 dark:text-slate-400'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {todo.title}
                            </span>
                            <Badge variant={cat.badge} label={`${cat.emoji} ${cat.name}`} />
                            <Badge variant={prio.badge} label={prio.label} />
                            {todo.recurring && (
                              <Badge
                                icon={<Repeat size={12} />}
                                label={<span className="capitalize">{todo.recurringType}</span>}
                              />
                            )}
                          </div>

                          {todo.description && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                              {todo.description}
                            </p>
                          )}

                          {todo.dueDate && (
                            <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 mt-1">
                              <Calendar className="w-3 h-3" />
                              <span>
                                Due {new Date(todo.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <IconButton
                          label={`Edit "${todo.title}"`}
                          tooltip="Edit"
                          variant="ghost"
                          icon={<Edit2 size={16} />}
                          onClick={() => setEditingTodo(todo)}
                        />
                        <IconButton
                          label={`Delete "${todo.title}"`}
                          tooltip="Delete"
                          variant="ghost"
                          icon={<Trash2 size={16} />}
                          onClick={() => setDeletingTodo(todo)}
                        />
                      </div>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* ─── ADD, EDIT AND DELETE DIALOGS ──────────────────────────────── */}
      <Dialog isOpen={showAddModal} onOpenChange={setShowAddModal} purpose="form" width={512}>
        <DialogHeader
          title="Create New Fitness Task"
          subtitle="Add a meal prep, workout routine, or healthy habit to track."
          onOpenChange={setShowAddModal}
        />
        {showAddModal && (
          <TaskForm
            initialTodo={emptyTodo}
            submitLabel="Add Task"
            onSubmit={handleAddTodo}
            onCancel={() => setShowAddModal(false)}
          />
        )}
      </Dialog>

      <Dialog
        isOpen={Boolean(editingTodo)}
        onOpenChange={() => setEditingTodo(null)}
        purpose="form"
        width={512}
      >
        <DialogHeader
          title="Edit Task"
          subtitle="Update your task details or target date."
          onOpenChange={() => setEditingTodo(null)}
        />
        {editingTodo && (
          <TaskForm
            key={editingTodo._id}
            initialTodo={editingTodo}
            submitLabel="Update Task"
            onSubmit={handleEditTodo}
            onCancel={() => setEditingTodo(null)}
          />
        )}
      </Dialog>

      <AlertDialog
        isOpen={Boolean(deletingTodo)}
        onOpenChange={() => setDeletingTodo(null)}
        title="Delete this task?"
        description={`"${deletingTodo?.title || ''}" will be permanently deleted.`}
        actionLabel="Delete"
        onAction={handleDeleteTodo}
      />
    </PageContainer>
  );
};

export default Todos;
