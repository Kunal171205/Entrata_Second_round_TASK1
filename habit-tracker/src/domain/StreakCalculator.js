/**
 * DOMAIN LAYER
 * StreakCalculator — pure business logic for computing streaks.
 * Accepts plain data; zero outward dependencies.
 */
export class StreakCalculator {
  /**
   * Compute current and longest streak for a DAILY habit.
   *
   * Current streak: count of consecutive completed days ending today (or yesterday,
   * if today hasn't been completed yet — we still keep the streak alive until midnight).
   * Any gap resets to 0.
   *
   * @param {string[]} completedDates  Array of YYYY-MM-DD strings that are completed
   * @param {string}   today           YYYY-MM-DD string representing "today"
   * @returns {{ current: number, longest: number }}
   */
  static daily(completedDates, today) {
    if (!completedDates || completedDates.length === 0) return { current: 0, longest: 0 };

    const dateSet = new Set(completedDates);
    const todayMs = StreakCalculator._parseDate(today);

    // Build a sorted unique list of completed timestamps (ms)
    const sorted = [...dateSet]
      .map(d => StreakCalculator._parseDate(d))
      .filter(ms => !isNaN(ms))
      .sort((a, b) => a - b);

    if (sorted.length === 0) return { current: 0, longest: 0 };

    const DAY = 86_400_000;

    // ── longest streak (any window) ──
    let longest = 1;
    let run = 1;
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] - sorted[i - 1] === DAY) {
        run++;
        longest = Math.max(longest, run);
      } else {
        run = 1;
      }
    }

    // ── current streak (ends today or yesterday) ──
    const lastCompleted = sorted[sorted.length - 1];
    const diffFromToday = todayMs - lastCompleted;

    // If last completion is more than 1 day ago, streak is 0
    if (diffFromToday > DAY) return { current: 0, longest };

    // Walk backwards from last completed day
    let current = 1;
    for (let i = sorted.length - 2; i >= 0; i--) {
      if (sorted[i + 1] - sorted[i] === DAY) {
        current++;
      } else {
        break;
      }
    }

    return { current, longest };
  }

  /**
   * Compute current and longest streak for a WEEKLY habit.
   *
   * Each ISO week (Mon–Sun) where completions >= targetPerWeek counts as a "hit".
   * Consecutive hit-weeks form a streak.
   *
   * @param {string[]} completedDates   Array of YYYY-MM-DD strings that are completed
   * @param {number}   targetPerWeek    Minimum completions required in a week
   * @param {string}   today            YYYY-MM-DD string
   * @returns {{ current: number, longest: number }}
   */
  static weekly(completedDates, targetPerWeek, today) {
    if (!completedDates || completedDates.length === 0) return { current: 0, longest: 0 };

    const target = targetPerWeek ?? 1;

    // Group completions by ISO week key "YYYY-WNN"
    const weekCounts = {};
    for (const d of completedDates) {
      const key = StreakCalculator._isoWeekKey(d);
      weekCounts[key] = (weekCounts[key] ?? 0) + 1;
    }

    // Collect weeks that met the target, sorted chronologically
    const hitWeeks = Object.entries(weekCounts)
      .filter(([, count]) => count >= target)
      .map(([key]) => key)
      .sort();

    if (hitWeeks.length === 0) return { current: 0, longest: 0 };

    // ── longest streak ──
    let longest = 1;
    let run = 1;
    for (let i = 1; i < hitWeeks.length; i++) {
      if (StreakCalculator._weeksDiff(hitWeeks[i - 1], hitWeeks[i]) === 1) {
        run++;
        longest = Math.max(longest, run);
      } else {
        run = 1;
      }
    }

    // ── current streak (last hit week must be current or previous week) ──
    const currentWeekKey = StreakCalculator._isoWeekKey(today);
    const lastHitWeek = hitWeeks[hitWeeks.length - 1];
    const diff = StreakCalculator._weeksDiff(lastHitWeek, currentWeekKey);

    if (diff > 1) return { current: 0, longest };

    let current = 1;
    for (let i = hitWeeks.length - 2; i >= 0; i--) {
      if (StreakCalculator._weeksDiff(hitWeeks[i], hitWeeks[i + 1]) === 1) {
        current++;
      } else {
        break;
      }
    }

    return { current, longest };
  }

  // ── private helpers ──────────────────────────────────────────────────────────

  /** Parse YYYY-MM-DD → ms timestamp (midnight UTC) */
  static _parseDate(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  }

  /**
   * Return ISO week key "YYYY-WNN" for a YYYY-MM-DD string.
   * Uses Thursday-based ISO week numbering.
   */
  static _isoWeekKey(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    // Set to nearest Thursday (makes week number consistent with ISO)
    const thursday = new Date(date);
    thursday.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1));
    const weekNum = Math.ceil(((thursday - yearStart) / 86_400_000 + 1) / 7);
    return `${thursday.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
  }

  /**
   * Difference in weeks between two ISO week keys (a then b).
   * Returns b - a in weeks.
   */
  static _weeksDiff(keyA, keyB) {
    const toMs = (key) => {
      const [year, week] = key.split('-W').map(Number);
      // ISO week 1 = week containing Jan 4th
      const jan4 = new Date(Date.UTC(year, 0, 4));
      const monday = new Date(jan4);
      monday.setUTCDate(jan4.getUTCDate() - (jan4.getUTCDay() || 7) + 1);
      monday.setUTCDate(monday.getUTCDate() + (week - 1) * 7);
      return monday.getTime();
    };
    return Math.round((toMs(keyB) - toMs(keyA)) / (7 * 86_400_000));
  }
}
