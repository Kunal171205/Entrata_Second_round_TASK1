/**
 * APPLICATION LAYER
 * HabitService — all use-cases for the habit tracker.
 *
 * Orchestrates domain entities and the repository interface.
 * Contains ALL business logic that spans multiple domain objects.
 * Zero React/UI dependencies.
 *
 * Dependency direction: Application → Domain ← Infrastructure
 * (HabitService depends on HabitRepository interface, not on the concrete class)
 */
import { Habit } from '../domain/Habit.js';
import { StreakCalculator } from '../domain/StreakCalculator.js';

export class HabitService {
  /**
   * @param {import('../infrastructure/HabitRepository').HabitRepository} repository
   */
  constructor(repository) {
    this._repo = repository;
  }

  // ── helpers ──────────────────────────────────────────────────────────────────

  /** @returns {string} today as YYYY-MM-DD in local time */
  _today() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // ── use-cases ────────────────────────────────────────────────────────────────

  /**
   * Add a new habit.
   * @param {{ name: string, frequency: 'daily'|'weekly', targetPerWeek?: number, notes?: string }} dto
   * @returns {Habit}
   * @throws {Error} if name is empty
   */
  addHabit({ name, frequency, targetPerWeek, notes }) {
    if (!name || !name.trim()) throw new Error('Habit name cannot be empty');
    const habit = new Habit({
      id: crypto.randomUUID(),
      name,
      frequency,
      targetPerWeek: frequency === 'weekly' ? (targetPerWeek ?? 1) : null,
      notes: notes ?? '',
      createdAt: new Date().toISOString(),
      archived: false,
    });
    this._repo.save(habit);
    return habit;
  }

  /**
   * Edit an existing habit's mutable fields.
   * @param {string} id
   * @param {{ name?: string, frequency?: string, targetPerWeek?: number, notes?: string }} dto
   * @returns {Habit}
   * @throws {Error} if habit not found or name is empty
   */
  editHabit(id, { name, frequency, targetPerWeek, notes }) {
    const habits = this._repo.getAll();
    const existing = habits.find(h => h.id === id);
    if (!existing) throw new Error(`Habit ${id} not found`);

    const newName = name !== undefined ? name : existing.name;
    if (!newName || !newName.trim()) throw new Error('Habit name cannot be empty');

    const newFrequency = frequency !== undefined ? frequency : existing.frequency;
    const updated = new Habit({
      ...existing.toJSON(),
      name: newName,
      frequency: newFrequency,
      targetPerWeek: newFrequency === 'weekly'
        ? (targetPerWeek !== undefined ? targetPerWeek : (existing.targetPerWeek ?? 1))
        : null,
      notes: notes !== undefined ? notes : existing.notes,
    });
    this._repo.save(updated);
    return updated;
  }

  /**
   * Toggle today's completion for a habit.
   * Completing twice = uncomplete (toggle).
   * @param {string} habitId
   * @returns {{ completed: boolean, date: string }}
   */
  completeToday(habitId) {
    const today = this._today();
    const completions = this._repo.getCompletions(habitId);
    const existing = completions.find(c => c.date === today);
    const newCompleted = existing ? !existing.completed : true;
    this._repo.setCompletion(habitId, today, newCompleted);
    return { completed: newCompleted, date: today };
  }

  /**
   * Archive a habit (keeps all completion history).
   * @param {string} id
   * @returns {Habit}
   */
  archiveHabit(id) {
    const habits = this._repo.getAll();
    const existing = habits.find(h => h.id === id);
    if (!existing) throw new Error(`Habit ${id} not found`);
    const updated = new Habit({ ...existing.toJSON(), archived: true });
    this._repo.save(updated);
    return updated;
  }

  /**
   * Unarchive a habit.
   * @param {string} id
   * @returns {Habit}
   */
  unarchiveHabit(id) {
    const habits = this._repo.getAll();
    const existing = habits.find(h => h.id === id);
    if (!existing) throw new Error(`Habit ${id} not found`);
    const updated = new Habit({ ...existing.toJSON(), archived: false });
    this._repo.save(updated);
    return updated;
  }

  /**
   * Reset a habit — clears all completion history but keeps the habit itself.
   * @param {string} id
   */
  resetHabit(id) {
    const habits = this._repo.getAll();
    const existing = habits.find(h => h.id === id);
    if (!existing) throw new Error(`Habit ${id} not found`);
    this._repo.clearCompletions(id);
  }

  /**
   * Permanently delete a habit and all its completions.
   * @param {string} id
   */
  deleteHabit(id) {
    this._repo.delete(id);
  }

  /**
   * Get all active (non-archived) habits with enriched streak data.
   * @returns {HabitViewModel[]}
   */
  getActiveHabits() {
    return this._buildViewModels(false);
  }

  /**
   * Get all archived habits with enriched streak data.
   * @returns {HabitViewModel[]}
   */
  getArchivedHabits() {
    return this._buildViewModels(true);
  }

  /**
   * Get the last 7 days as YYYY-MM-DD strings (today last).
   * @returns {string[]}
   */
  getLast7Days() {
    const days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      days.push(`${y}-${m}-${day}`);
    }
    return days;
  }

  // ── private ──────────────────────────────────────────────────────────────────

  /**
   * Build enriched view models for habits.
   * @param {boolean} archived
   * @returns {HabitViewModel[]}
   */
  _buildViewModels(archived) {
    const today = this._today();
    const habits = this._repo.getAll().filter(h => h.archived === archived);

    return habits.map(habit => {
      const allCompletions = this._repo.getCompletions(habit.id);
      const completedDates = allCompletions
        .filter(c => c.completed)
        .map(c => c.date);

      let streak;
      if (habit.frequency === 'daily') {
        streak = StreakCalculator.daily(completedDates, today);
      } else {
        streak = StreakCalculator.weekly(completedDates, habit.targetPerWeek ?? 1, today);
      }

      const last7 = this.getLast7Days();
      const completionMap = {};
      for (const c of allCompletions) {
        completionMap[c.date] = c.completed;
      }
      const weekDots = last7.map(date => ({
        date,
        completed: completionMap[date] ?? false,
      }));

      const todayCompleted = completionMap[today] ?? false;

      return {
        habit,
        currentStreak: streak.current,
        longestStreak: streak.longest,
        weekDots,
        todayCompleted,
      };
    });
  }
}

/**
 * @typedef {Object} HabitViewModel
 * @property {import('../domain/Habit').Habit} habit
 * @property {number} currentStreak
 * @property {number} longestStreak
 * @property {{ date: string, completed: boolean }[]} weekDots
 * @property {boolean} todayCompleted
 */
