/**
 * INFRASTRUCTURE LAYER
 * LocalStorageHabitRepository — concrete implementation of HabitRepository.
 *
 * Persistence boundary: all domain data is serialised as JSON under two
 * fixed localStorage keys:
 *   "habits"      → Habit[]
 *   "completions" → Completion[]
 *
 * Swapping this class for an API-backed implementation requires no changes
 * outside this file.
 */
import { HabitRepository } from './HabitRepository.js';
import { Habit } from '../domain/Habit.js';
import { Completion } from '../domain/Completion.js';

const HABITS_KEY = 'habits';
const COMPLETIONS_KEY = 'completions';

export class LocalStorageHabitRepository extends HabitRepository {
  // ── private helpers ──────────────────────────────────────────────────────────

  /** @returns {Habit[]} */
  _readHabits() {
    try {
      const raw = localStorage.getItem(HABITS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(obj => Habit.fromJSON(obj));
    } catch {
      return [];
    }
  }

  /** @param {Habit[]} habits */
  _writeHabits(habits) {
    localStorage.setItem(HABITS_KEY, JSON.stringify(habits.map(h => h.toJSON())));
  }

  /** @returns {Completion[]} */
  _readCompletions() {
    try {
      const raw = localStorage.getItem(COMPLETIONS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(obj => Completion.fromJSON(obj));
    } catch {
      return [];
    }
  }

  /** @param {Completion[]} completions */
  _writeCompletions(completions) {
    localStorage.setItem(COMPLETIONS_KEY, JSON.stringify(completions.map(c => c.toJSON())));
  }

  // ── interface methods ────────────────────────────────────────────────────────

  /** @returns {Habit[]} */
  getAll() {
    return this._readHabits();
  }

  /** @param {Habit} habit */
  save(habit) {
    const habits = this._readHabits();
    const idx = habits.findIndex(h => h.id === habit.id);
    if (idx === -1) {
      habits.push(habit);
    } else {
      habits[idx] = habit;
    }
    this._writeHabits(habits);
  }

  /** @param {string} id */
  delete(id) {
    const habits = this._readHabits().filter(h => h.id !== id);
    this._writeHabits(habits);
    // Also remove associated completions
    const completions = this._readCompletions().filter(c => c.habitId !== id);
    this._writeCompletions(completions);
  }

  /**
   * @param {string} habitId
   * @returns {Completion[]}
   */
  getCompletions(habitId) {
    return this._readCompletions().filter(c => c.habitId === habitId);
  }

  /**
   * @param {string}  habitId
   * @param {string}  date
   * @param {boolean} completed
   */
  setCompletion(habitId, date, completed) {
    const completions = this._readCompletions();
    const idx = completions.findIndex(c => c.habitId === habitId && c.date === date);

    if (idx === -1) {
      // Create new
      const newCompletion = new Completion({
        id: crypto.randomUUID(),
        habitId,
        date,
        completed,
      });
      completions.push(newCompletion);
    } else {
      // Update existing (toggle)
      completions[idx] = new Completion({
        ...completions[idx].toJSON(),
        completed,
      });
    }

    this._writeCompletions(completions);
  }

  /** @param {string} habitId */
  clearCompletions(habitId) {
    const completions = this._readCompletions().filter(c => c.habitId !== habitId);
    this._writeCompletions(completions);
  }
}
