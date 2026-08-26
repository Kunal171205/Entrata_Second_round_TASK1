/**
 * PRESENTATION LAYER — React Frontend
 *
 * Uses htm (hyperscript tagged templates) for JSX-like syntax without a build step.
 * All state is fetched from the Flask API — zero business logic in this file.
 *
 * Fix notes: htm conditional rendering must use ternary (? :) not && to avoid
 * React error #31 (objects as React children). Arrays use explicit map() with null guard.
 */

import { html } from 'htm/react';
import { useState, useEffect, useCallback, useRef } from 'react';
import { createRoot } from 'react-dom/client';

// ─────────────────────────────────────────────────────────────────────────────
// API client — thin fetch wrapper, zero business logic
// ─────────────────────────────────────────────────────────────────────────────
const API = {
  base: '/api',
  async get(path) {
    const res = await fetch(this.base + path);
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },
  async post(path, body) {
    const res = await fetch(this.base + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body != null ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(await res.text());
    return res.status === 204 ? null : res.json();
  },
  async patch(path, body) {
    const res = await fetch(this.base + path, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },
  async del(path) {
    const res = await fetch(this.base + path, { method: 'DELETE' });
    if (!res.ok) throw new Error(await res.text());
    return null;
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// useHabits hook
// ─────────────────────────────────────────────────────────────────────────────
function useHabits() {
  const [activeHabits, setActiveHabits] = useState([]);
  const [archivedHabits, setArchivedHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type, id: Date.now() });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [active, archived] = await Promise.all([
        API.get('/habits'),
        API.get('/habits?archived=true'),
      ]);
      setActiveHabits(active);
      setArchivedHabits(archived);
    } catch (e) {
      showToast('Failed to load: ' + e.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { refresh(); }, [refresh]);

  const addHabit = useCallback(async (dto) => {
    try { await API.post('/habits', dto); await refresh(); showToast('Habit added!'); }
    catch (e) { showToast(e.message, 'error'); }
  }, [refresh, showToast]);

  const editHabit = useCallback(async (id, dto) => {
    try { await API.patch('/habits/' + id, dto); await refresh(); showToast('Habit updated'); }
    catch (e) { showToast(e.message, 'error'); }
  }, [refresh, showToast]);

  const completeToday = useCallback(async (id) => {
    try {
      const result = await API.post('/habits/' + id + '/complete');
      await refresh();
      showToast(result.completed ? 'Completed!' : 'Unmarked');
    } catch (e) { showToast(e.message, 'error'); }
  }, [refresh, showToast]);

  const archiveHabit = useCallback(async (id) => {
    try { await API.post('/habits/' + id + '/archive'); await refresh(); showToast('Archived'); }
    catch (e) { showToast(e.message, 'error'); }
  }, [refresh, showToast]);

  const unarchiveHabit = useCallback(async (id) => {
    try { await API.post('/habits/' + id + '/unarchive'); await refresh(); showToast('Restored'); }
    catch (e) { showToast(e.message, 'error'); }
  }, [refresh, showToast]);

  const resetHabit = useCallback(async (id) => {
    try { await API.post('/habits/' + id + '/reset'); await refresh(); showToast('Progress reset'); }
    catch (e) { showToast(e.message, 'error'); }
  }, [refresh, showToast]);

  const deleteHabit = useCallback(async (id) => {
    try { await API.del('/habits/' + id); await refresh(); showToast('Deleted'); }
    catch (e) { showToast(e.message, 'error'); }
  }, [refresh, showToast]);

  return {
    activeHabits, archivedHabits, loading, toast,
    addHabit, editHabit, completeToday,
    archiveHabit, unarchiveHabit, resetHabit, deleteHabit,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// StreakBadge
// ─────────────────────────────────────────────────────────────────────────────
function StreakBadge({ current, longest, frequency }) {
  const empty = current === 0;
  const unit = frequency === 'daily' ? 'd' : 'wk';
  return html`
    <div class="flex items-center gap-3">
      <div
        class=${`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold transition-all
          ${empty ? 'bg-gray-100 text-gray-400' : 'bg-indigo-100 text-indigo-700'}`}
        title=${'Current streak: ' + current + ' ' + (frequency === 'daily' ? 'day(s)' : 'week(s)')}>
        <span class="text-base">🔥</span>
        <span>${current}</span>
        <span class="text-xs font-normal opacity-70">${unit}</span>
      </div>
      ${longest > 0 ? html`
        <div class="flex items-center gap-1 text-xs text-gray-400" title=${'Longest: ' + longest}>
          <span>🏆</span>
          <span>${longest}</span>
        </div>
      ` : null}
    </div>
  `;
}

// ─────────────────────────────────────────────────────────────────────────────
// WeeklyView — 7-day dot strip
// ─────────────────────────────────────────────────────────────────────────────
const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function WeeklyView({ weekDots }) {
  const todayDate = weekDots.length > 0 ? weekDots[weekDots.length - 1].date : '';
  return html`
    <div class="flex items-end gap-1.5" aria-label="Last 7 days">
      ${weekDots.map(({ date, completed }) => {
        const d = new Date(date + 'T00:00:00');
        const label = DAY_LABELS[d.getDay()];
        const isToday = date === todayDate;
        return html`
          <div key=${date} class="flex flex-col items-center gap-1">
            <div
              class=${`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all duration-300
                ${completed
                  ? 'bg-indigo-500 border-indigo-500 shadow-sm'
                  : isToday
                  ? 'border-indigo-400 border-dashed bg-transparent'
                  : 'border-gray-200 bg-gray-50'}`}
              title=${date + ': ' + (completed ? 'Done' : 'Not done')}>
              ${completed ? html`
                <svg class="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
                </svg>
              ` : null}
            </div>
            <span class=${`text-[10px] font-medium ${isToday ? 'text-indigo-500' : 'text-gray-400'}`}>
              ${label}
            </span>
          </div>
        `;
      })}
    </div>
  `;
}

// ─────────────────────────────────────────────────────────────────────────────
// OverflowMenu
// ─────────────────────────────────────────────────────────────────────────────
function OverflowMenu({ archived, onEdit, onArchive, onUnarchive, onReset, onDelete }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const act = (fn) => () => { setOpen(false); fn(); };

  return html`
    <div class="relative" ref=${ref}>
      <button
        onClick=${() => setOpen(v => !v)}
        class="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
        aria-label="More options">
        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z"/>
        </svg>
      </button>

      ${open ? html`
        <div class="absolute right-0 top-full mt-1 w-48 bg-white rounded-xl shadow-xl border border-gray-100 z-20 overflow-hidden">
          ${!archived ? html`
            <button
              onClick=${act(onEdit)}
              class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors text-left">
              ✏️ Edit
            </button>
          ` : null}
          ${archived ? html`
            <button
              onClick=${act(onUnarchive)}
              class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors text-left">
              📂 Unarchive
            </button>
          ` : html`
            <button
              onClick=${act(onArchive)}
              class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors text-left">
              🗄️ Archive
            </button>
          `}
          <button
            onClick=${act(onReset)}
            class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-amber-600 hover:bg-amber-50 transition-colors text-left">
            🔄 Reset progress
          </button>
          <div class="border-t border-gray-100"></div>
          <button
            onClick=${act(onDelete)}
            class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-500 hover:bg-red-50 transition-colors text-left">
            🗑️ Delete
          </button>
        </div>
      ` : null}
    </div>
  `;
}

// ─────────────────────────────────────────────────────────────────────────────
// HabitCard
// ─────────────────────────────────────────────────────────────────────────────
function HabitCard({ vm, onComplete, onEdit, onArchive, onUnarchive, onReset, onDelete }) {
  const { habit, current_streak, longest_streak, week_dots, today_completed } = vm;
  const [bouncing, setBouncing] = useState(false);

  const handleComplete = () => {
    setBouncing(true);
    onComplete();
    setTimeout(() => setBouncing(false), 350);
  };

  const freqLabel = habit.frequency === 'daily' ? 'Daily' : (habit.target_per_week + 'x/wk');

  return html`
    <article class=${`relative bg-white rounded-2xl border shadow-sm transition-all duration-300
      ${habit.archived ? 'opacity-60 border-gray-200' : 'border-gray-100 hover:shadow-lg hover:-translate-y-0.5'}
      ${bouncing ? 'scale-[0.97]' : ''}`}>

      <div class="flex items-start justify-between px-5 pt-5 pb-3">
        <div class="flex-1 min-w-0 pr-2">
          <div class="flex items-center gap-2 flex-wrap">
            <h3 class="text-base font-bold text-gray-900">${habit.name}</h3>
            <span class=${`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full
              ${habit.frequency === 'daily' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>
              ${freqLabel}
            </span>
            ${habit.archived ? html`
              <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">Archived</span>
            ` : null}
          </div>
          ${habit.notes ? html`<p class="text-xs text-gray-400 mt-0.5 truncate">${habit.notes}</p>` : null}
        </div>

        <${OverflowMenu}
          archived=${habit.archived}
          onEdit=${onEdit}
          onArchive=${onArchive}
          onUnarchive=${onUnarchive}
          onReset=${onReset}
          onDelete=${onDelete}
        />
      </div>

      <div class="px-5 pb-3">
        <${StreakBadge} current=${current_streak} longest=${longest_streak} frequency=${habit.frequency} />
      </div>

      <div class="px-5 pb-4">
        <${WeeklyView} weekDots=${week_dots} />
      </div>

      ${!habit.archived ? html`
        <div class="px-5 pb-5">
          <button
            onClick=${handleComplete}
            class=${`w-full min-h-[44px] rounded-xl font-semibold text-sm transition-all duration-200
              flex items-center justify-center gap-2
              ${today_completed
                ? 'bg-indigo-50 text-indigo-600 border-2 border-indigo-200 hover:bg-indigo-100'
                : 'bg-indigo-500 text-white hover:bg-indigo-600 active:scale-95 shadow-sm'}`}
            aria-label=${today_completed ? 'Mark as not done today' : 'Mark as done today'}>
            ${today_completed ? html`
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
              </svg>
              Done today
            ` : html`
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="9"/>
              </svg>
              Mark complete
            `}
          </button>
        </div>
      ` : null}
    </article>
  `;
}

// ─────────────────────────────────────────────────────────────────────────────
// HabitForm modal
// ─────────────────────────────────────────────────────────────────────────────
function HabitForm({ initial, onSubmit, onCancel, isEdit }) {
  const [name, setName] = useState(initial ? initial.name : '');
  const [frequency, setFrequency] = useState(initial ? initial.frequency : 'daily');
  const [targetPerWeek, setTargetPerWeek] = useState(initial ? (initial.target_per_week || 3) : 3);
  const [notes, setNotes] = useState(initial ? (initial.notes || '') : '');
  const [error, setError] = useState('');
  const nameRef = useRef(null);

  useEffect(() => { nameRef.current && nameRef.current.focus(); }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) { setError('Habit name is required.'); return; }
    setError('');
    onSubmit({
      name: name.trim(),
      frequency,
      target_per_week: frequency === 'weekly' ? Number(targetPerWeek) : null,
      notes: notes.trim(),
    });
  };

  return html`
    <div
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick=${(e) => { if (e.target === e.currentTarget) onCancel(); }}
      role="dialog" aria-modal="true">

      <div class="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div class="px-6 pt-6 pb-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 class="text-xl font-bold text-gray-900">${isEdit ? 'Edit Habit' : 'New Habit'}</h2>
            <p class="text-sm text-gray-500 mt-0.5">${isEdit ? 'Update your habit.' : 'Add a habit to track daily or weekly.'}</p>
          </div>
          <button onClick=${onCancel} class="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 transition-colors text-xl">×</button>
        </div>

        <form onSubmit=${handleSubmit} class="px-6 pt-5 pb-6 space-y-5" novalidate>
          <div>
            <label for="habit-name" class="block text-sm font-semibold text-gray-700 mb-1.5">
              Habit name <span class="text-red-500">*</span>
            </label>
            <input
              ref=${nameRef}
              id="habit-name"
              type="text"
              value=${name}
              onInput=${e => { setName(e.target.value); setError(''); }}
              placeholder="e.g. Morning run, Read 20 pages..."
              maxlength="80"
              class=${`w-full px-4 py-3 rounded-xl border text-gray-900 placeholder-gray-400 text-sm
                focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition
                ${error ? 'border-red-400 bg-red-50' : 'border-gray-200 bg-gray-50'}`}
            />
            ${error ? html`<p class="mt-1.5 text-xs text-red-500 font-medium">${error}</p>` : null}
          </div>

          <div>
            <label class="block text-sm font-semibold text-gray-700 mb-2">Frequency</label>
            <div class="flex gap-3">
              ${['daily', 'weekly'].map(f => html`
                <button key=${f} type="button"
                  onClick=${() => setFrequency(f)}
                  class=${`flex-1 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all
                    ${frequency === f
                      ? 'bg-indigo-500 border-indigo-500 text-white shadow-sm'
                      : 'bg-white border-gray-200 text-gray-600 hover:border-indigo-300'}`}>
                  ${f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              `)}
            </div>
          </div>

          ${frequency === 'weekly' ? html`
            <div>
              <label for="target-week" class="block text-sm font-semibold text-gray-700 mb-1.5">
                Target per week
              </label>
              <div class="flex items-center gap-3">
                <input id="target-week" type="range" min="1" max="7"
                  value=${targetPerWeek}
                  onInput=${e => setTargetPerWeek(e.target.value)}
                  class="flex-1" />
                <span class="w-12 text-center text-indigo-600 font-bold text-lg">${targetPerWeek}x</span>
              </div>
              <p class="mt-1 text-xs text-gray-400">Completions per week to maintain streak</p>
            </div>
          ` : null}

          <div>
            <label for="habit-notes" class="block text-sm font-semibold text-gray-700 mb-1.5">
              Notes <span class="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea id="habit-notes" rows="2" maxlength="300"
              onInput=${e => setNotes(e.target.value)}
              placeholder="Why does this habit matter to you?"
              class="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-gray-900
                placeholder-gray-400 text-sm resize-none focus:outline-none focus:ring-2
                focus:ring-indigo-400 focus:border-transparent transition">${notes}</textarea>
          </div>

          <div class="flex gap-3 pt-1">
            <button type="button" onClick=${onCancel}
              class="flex-1 py-3 rounded-xl border-2 border-gray-200 text-gray-600 font-semibold
                text-sm hover:bg-gray-50 transition-colors min-h-[44px]">
              Cancel
            </button>
            <button type="submit"
              class="flex-1 py-3 rounded-xl bg-indigo-500 text-white font-semibold text-sm
                hover:bg-indigo-600 active:scale-95 transition-all shadow-sm min-h-[44px]">
              ${isEdit ? 'Save Changes' : 'Add Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

// ─────────────────────────────────────────────────────────────────────────────
// WeeklySummaryPanel
// ─────────────────────────────────────────────────────────────────────────────
function WeeklySummaryPanel({ habits }) {
  if (habits.length === 0) return null;

  const completedToday = habits.filter(vm => vm.today_completed).length;
  const total = habits.length;
  const pct = total > 0 ? Math.round((completedToday / total) * 100) : 0;

  const dayTotals = {};
  habits.forEach(vm => {
    vm.week_dots.forEach(({ date, completed }) => {
      dayTotals[date] = (dayTotals[date] || 0) + (completed ? 1 : 0);
    });
  });
  const sortedDays = Object.keys(dayTotals).sort();
  const todayKey = sortedDays[sortedDays.length - 1];

  return html`
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm px-6 py-5 mb-6">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-base font-bold text-gray-900">Weekly Summary</h2>
        <div class="flex items-center gap-2 text-sm">
          <span class="font-bold text-indigo-600">${completedToday}/${total}</span>
          <span class="text-gray-400">done today</span>
        </div>
      </div>

      <div class="h-2 bg-gray-100 rounded-full overflow-hidden mb-5">
        <div class="h-full bg-indigo-500 rounded-full transition-all duration-500"
             style=${'width: ' + pct + '%'}></div>
      </div>

      <div class="flex gap-1.5 items-end" style="height: 60px;">
        ${sortedDays.map(date => {
          const count = dayTotals[date];
          const d = new Date(date + 'T00:00:00');
          const label = DAY_LABELS[d.getDay()];
          const barPct = total > 0 ? (count / total) * 100 : 0;
          const isToday = date === todayKey;
          const barHeight = Math.max(4, barPct * 0.44);
          return html`
            <div key=${date} class="flex-1 flex flex-col items-center gap-1" title=${date + ': ' + count + '/' + total}>
              <div class="w-full rounded-t-md transition-all duration-300"
                   style=${'height: ' + barHeight + 'px; background: ' + (isToday ? '#6366f1' : '#c7d2fe') + ';'}></div>
              <span class=${'text-[9px] font-medium ' + (isToday ? 'text-indigo-500' : 'text-gray-400')}>
                ${label}
              </span>
            </div>
          `;
        })}
      </div>
    </div>
  `;
}

// ─────────────────────────────────────────────────────────────────────────────
// Toast
// ─────────────────────────────────────────────────────────────────────────────
function Toast({ toast }) {
  if (!toast) return null;
  return html`
    <div
      class=${'fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl shadow-xl text-sm font-semibold flex items-center gap-2 ' +
        (toast.type === 'error' ? 'bg-red-500 text-white' : 'bg-gray-900 text-white')}
      role="status" aria-live="polite">
      ${toast.msg}
    </div>
  `;
}

// ─────────────────────────────────────────────────────────────────────────────
// EmptyState
// ─────────────────────────────────────────────────────────────────────────────
function EmptyState({ onAdd }) {
  return html`
    <div class="flex flex-col items-center justify-center py-20 text-center px-6">
      <div class="text-6xl mb-4">🌱</div>
      <h3 class="text-xl font-bold text-gray-700 mb-2">No habits yet</h3>
      <p class="text-gray-400 text-sm mb-6 max-w-xs">
        Start building your routine — add your first habit and watch your streak grow.
      </p>
      <button onClick=${onAdd}
        class="px-6 py-3 bg-indigo-500 text-white font-semibold rounded-xl hover:bg-indigo-600
               transition-colors shadow-sm min-h-[44px]">
        Add your first habit
      </button>
    </div>
  `;
}

// ─────────────────────────────────────────────────────────────────────────────
// SkeletonCard
// ─────────────────────────────────────────────────────────────────────────────
function SkeletonCard() {
  return html`
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
      <div class="h-4 bg-gray-200 rounded w-3/5 animate-pulse"></div>
      <div class="h-3 bg-gray-100 rounded w-2/5 animate-pulse"></div>
      <div class="flex gap-2 mt-3">
        ${[0,1,2,3,4,5,6].map(i => html`<div key=${i} class="w-7 h-7 rounded-full bg-gray-100 animate-pulse"></div>`)}
      </div>
      <div class="h-11 bg-gray-100 rounded-xl animate-pulse mt-2"></div>
    </div>
  `;
}

// ─────────────────────────────────────────────────────────────────────────────
// ConfirmDialog
// ─────────────────────────────────────────────────────────────────────────────
function ConfirmDialog({ message, onConfirm, onCancel }) {
  return html`
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick=${(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div class="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm">
        <p class="text-gray-800 font-semibold text-center mb-5">${message}</p>
        <div class="flex gap-3">
          <button onClick=${onCancel}
            class="flex-1 py-2.5 rounded-xl border-2 border-gray-200 text-gray-600
                   font-semibold text-sm hover:bg-gray-50 transition-colors min-h-[44px]">
            Cancel
          </button>
          <button onClick=${onConfirm}
            class="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-semibold text-sm
                   hover:bg-red-600 transition-colors min-h-[44px]">
            Confirm
          </button>
        </div>
      </div>
    </div>
  `;
}

// ─────────────────────────────────────────────────────────────────────────────
// App — root component
// ─────────────────────────────────────────────────────────────────────────────
function App() {
  const {
    activeHabits, archivedHabits, loading, toast,
    addHabit, editHabit, completeToday,
    archiveHabit, unarchiveHabit, resetHabit, deleteHabit,
  } = useHabits();

  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [confirm, setConfirm] = useState(null);

  const openAdd = () => { setEditTarget(null); setShowForm(true); };
  const openEdit = (vm) => { setEditTarget(vm); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditTarget(null); };

  const handleSubmit = async (dto) => {
    if (editTarget) {
      await editHabit(editTarget.habit.id, dto);
    } else {
      await addHabit(dto);
    }
    closeForm();
  };

  const askConfirm = (message, fn) => {
    setConfirm({ message, onConfirm: async () => { setConfirm(null); await fn(); } });
  };

  return html`
    <div class="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-purple-50/20">
      <!-- Header -->
      <header class="sticky top-0 z-30 backdrop-blur-md bg-white/80 border-b border-gray-100/80">
        <div class="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 bg-indigo-500 rounded-xl flex items-center justify-center shadow-sm">
              <span class="text-white text-sm font-bold">H</span>
            </div>
            <div>
              <h1 class="text-lg font-extrabold text-gray-900 leading-tight">Habit Tracker</h1>
              <p class="text-[10px] text-gray-400 font-medium -mt-0.5">Build powerful routines</p>
            </div>
          </div>
          <button onClick=${openAdd} id="add-habit-btn"
            class="flex items-center gap-2 px-4 py-2 bg-indigo-500 text-white font-semibold
                   text-sm rounded-xl hover:bg-indigo-600 active:scale-95 transition-all shadow-sm min-h-[44px]">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/>
            </svg>
            <span class="hidden sm:inline">Add Habit</span>
            <span class="sm:hidden">Add</span>
          </button>
        </div>
      </header>

      <!-- Main -->
      <main class="max-w-3xl mx-auto px-4 sm:px-6 py-6">

        ${loading ? html`
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${[0,1,2,3].map(i => html`<${SkeletonCard} key=${i} />`)}
          </div>
        ` : html`
          <div>
            ${activeHabits.length > 0 ? html`<${WeeklySummaryPanel} habits=${activeHabits} />` : null}

            ${activeHabits.length === 0 ? html`
              <${EmptyState} onAdd=${openAdd} />
            ` : html`
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                ${activeHabits.map(vm => html`
                  <${HabitCard}
                    key=${vm.habit.id}
                    vm=${vm}
                    onComplete=${() => completeToday(vm.habit.id)}
                    onEdit=${() => openEdit(vm)}
                    onArchive=${() => askConfirm('Archive this habit? History is kept.', () => archiveHabit(vm.habit.id))}
                    onUnarchive=${() => unarchiveHabit(vm.habit.id)}
                    onReset=${() => askConfirm('Reset all progress for this habit?', () => resetHabit(vm.habit.id))}
                    onDelete=${() => askConfirm('Permanently delete this habit and all history?', () => deleteHabit(vm.habit.id))}
                  />
                `)}
              </div>
            `}

            ${archivedHabits.length > 0 ? html`
              <div class="mt-8">
                <button onClick=${() => setShowArchived(v => !v)}
                  class="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-700 transition-colors mb-4 min-h-[44px]">
                  <svg class=${'w-4 h-4 transition-transform ' + (showArchived ? 'rotate-90' : '')}
                       fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/>
                  </svg>
                  Archived (${archivedHabits.length})
                </button>

                ${showArchived ? html`
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    ${archivedHabits.map(vm => html`
                      <${HabitCard}
                        key=${vm.habit.id}
                        vm=${vm}
                        onComplete=${() => {}}
                        onEdit=${() => {}}
                        onArchive=${() => {}}
                        onUnarchive=${() => unarchiveHabit(vm.habit.id)}
                        onReset=${() => askConfirm('Reset all progress for this habit?', () => resetHabit(vm.habit.id))}
                        onDelete=${() => askConfirm('Permanently delete this habit and all history?', () => deleteHabit(vm.habit.id))}
                      />
                    `)}
                  </div>
                ` : null}
              </div>
            ` : null}
          </div>
        `}
      </main>

      <!-- Modals -->
      ${showForm ? html`
        <${HabitForm}
          initial=${editTarget ? editTarget.habit : null}
          isEdit=${!!editTarget}
          onSubmit=${handleSubmit}
          onCancel=${closeForm}
        />
      ` : null}

      ${confirm ? html`
        <${ConfirmDialog}
          message=${confirm.message}
          onConfirm=${confirm.onConfirm}
          onCancel=${() => setConfirm(null)}
        />
      ` : null}

      <${Toast} toast=${toast} />
    </div>
  `;
}

// Mount
const root = createRoot(document.getElementById('root'));
root.render(html`<${App} />`);
