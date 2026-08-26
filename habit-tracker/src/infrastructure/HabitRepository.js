/**
 * INFRASTRUCTURE LAYER
 * HabitRepository — interface (abstract base class).
 * All methods throw to signal unimplemented contract.
 *
 * Implementations must fulfil every method signature.
 */
export class HabitRepository {
  /** @returns {import('../domain/Habit').Habit[]} */
  getAll() {
    throw new Error('HabitRepository.getAll() not implemented');
  }

  /**
   * Persist (create or update) a Habit.
   * @param {import('../domain/Habit').Habit} habit
   */
  save(_habit) {
    throw new Error('HabitRepository.save() not implemented');
  }

  /**
   * Remove a Habit and all its Completions.
   * @param {string} id
   */
  delete(_id) {
    throw new Error('HabitRepository.delete() not implemented');
  }

  /**
   * Get all Completions for a given habit.
   * @param {string} habitId
   * @returns {import('../domain/Completion').Completion[]}
   */
  getCompletions(_habitId) {
    throw new Error('HabitRepository.getCompletions() not implemented');
  }

  /**
   * Upsert a completion record (creates or updates).
   * If completed = false for an existing record, removes / marks uncompleted.
   * @param {string}  habitId
   * @param {string}  date       YYYY-MM-DD
   * @param {boolean} completed
   */
  setCompletion(_habitId, _date, _completed) {
    throw new Error('HabitRepository.setCompletion() not implemented');
  }

  /**
   * Delete all completions for a given habit (used for "reset").
   * @param {string} habitId
   */
  clearCompletions(_habitId) {
    throw new Error('HabitRepository.clearCompletions() not implemented');
  }
}
