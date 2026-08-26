/**
 * DOMAIN LAYER
 * Habit entity — pure data class, zero outward dependencies.
 */
export class Habit {
  /**
   * @param {object} params
   * @param {string} params.id
   * @param {string} params.name
   * @param {'daily'|'weekly'} params.frequency
   * @param {number|null} [params.targetPerWeek]
   * @param {string} [params.notes]
   * @param {string} params.createdAt  ISO date string
   * @param {boolean} [params.archived]
   */
  constructor({ id, name, frequency, targetPerWeek = null, notes = '', createdAt, archived = false }) {
    if (!id) throw new Error('Habit requires an id');
    if (!name || !name.trim()) throw new Error('Habit name cannot be empty');
    if (!['daily', 'weekly'].includes(frequency)) throw new Error('frequency must be "daily" or "weekly"');

    this.id = id;
    this.name = name.trim();
    this.frequency = frequency;
    this.targetPerWeek = frequency === 'weekly' ? (targetPerWeek ?? 1) : null;
    this.notes = notes ?? '';
    this.createdAt = createdAt;
    this.archived = archived;
  }

  /** Return a plain object for serialisation */
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      frequency: this.frequency,
      targetPerWeek: this.targetPerWeek,
      notes: this.notes,
      createdAt: this.createdAt,
      archived: this.archived,
    };
  }

  /** Reconstruct from plain object (e.g. from localStorage) */
  static fromJSON(obj) {
    return new Habit(obj);
  }
}
