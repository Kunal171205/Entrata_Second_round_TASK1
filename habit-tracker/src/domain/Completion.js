/**
 * DOMAIN LAYER
 * Completion entity — records one habit completion on one date.
 * Zero outward dependencies.
 */
export class Completion {
  /**
   * @param {object} params
   * @param {string} params.id
   * @param {string} params.habitId
   * @param {string} params.date   YYYY-MM-DD
   * @param {boolean} params.completed
   */
  constructor({ id, habitId, date, completed }) {
    if (!id) throw new Error('Completion requires an id');
    if (!habitId) throw new Error('Completion requires a habitId');
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Completion requires a YYYY-MM-DD date');

    this.id = id;
    this.habitId = habitId;
    this.date = date;
    this.completed = Boolean(completed);
  }

  toJSON() {
    return {
      id: this.id,
      habitId: this.habitId,
      date: this.date,
      completed: this.completed,
    };
  }

  static fromJSON(obj) {
    return new Completion(obj);
  }
}
