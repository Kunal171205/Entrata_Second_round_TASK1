/**
 * PRESENTATION LAYER — Component
 * HabitForm — Add / Edit habit modal sheet.
 * Zero business logic; delegates to callbacks.
 *
 * @param {{
 *   initialValues?: { name: string, frequency: string, targetPerWeek: number, notes: string } | null,
 *   onSubmit: (dto: object) => void,
 *   onCancel: () => void,
 *   isEdit: boolean
 * }} props
 */
import { useState, useEffect, useRef } from 'react';

export function HabitForm({ initialValues = null, onSubmit, onCancel, isEdit }) {
  const [name, setName] = useState(initialValues?.name ?? '');
  const [frequency, setFrequency] = useState(initialValues?.frequency ?? 'daily');
  const [targetPerWeek, setTargetPerWeek] = useState(initialValues?.targetPerWeek ?? 3);
  const [notes, setNotes] = useState(initialValues?.notes ?? '');
  const [error, setError] = useState('');

  const nameRef = useRef(null);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Habit name is required.');
      nameRef.current?.focus();
      return;
    }
    setError('');
    onSubmit({
      name: name.trim(),
      frequency,
      targetPerWeek: frequency === 'weekly' ? Number(targetPerWeek) : null,
      notes: notes.trim(),
    });
  };

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-form-title"
    >
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-gray-100">
          <h2 id="habit-form-title" className="text-xl font-bold text-gray-900">
            {isEdit ? 'Edit Habit' : 'New Habit'}
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {isEdit ? 'Update your habit details.' : 'Define a habit to track daily or weekly.'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 pt-5 pb-6 space-y-5" noValidate>
          {/* Name */}
          <div>
            <label htmlFor="habit-name" className="block text-sm font-semibold text-gray-700 mb-1.5">
              Habit name <span className="text-red-500">*</span>
            </label>
            <input
              ref={nameRef}
              id="habit-name"
              type="text"
              value={name}
              onChange={e => { setName(e.target.value); setError(''); }}
              placeholder="e.g. Morning run, Read 20 pages…"
              maxLength={80}
              className={`w-full px-4 py-3 rounded-xl border text-gray-900 placeholder-gray-400 text-sm
                focus:outline-none focus:ring-2 focus:ring-accent-400 focus:border-transparent transition
                ${error ? 'border-red-400 bg-red-50' : 'border-gray-200 bg-gray-50'}`}
            />
            {error && <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>}
          </div>

          {/* Frequency */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Frequency</label>
            <div className="flex gap-3">
              {['daily', 'weekly'].map(f => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFrequency(f)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all
                    ${frequency === f
                      ? 'bg-accent-500 border-accent-500 text-white shadow-sm'
                      : 'bg-white border-gray-200 text-gray-600 hover:border-accent-300'
                    }`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Weekly target */}
          {frequency === 'weekly' && (
            <div>
              <label htmlFor="target-per-week" className="block text-sm font-semibold text-gray-700 mb-1.5">
                Target per week
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="target-per-week"
                  type="range"
                  min={1}
                  max={7}
                  value={targetPerWeek}
                  onChange={e => setTargetPerWeek(e.target.value)}
                  className="flex-1 accent-accent-500"
                />
                <span className="w-12 text-center text-accent-600 font-bold text-lg">
                  {targetPerWeek}×
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-400">
                Minimum completions per week to maintain streak
              </p>
            </div>
          )}

          {/* Notes */}
          <div>
            <label htmlFor="habit-notes" className="block text-sm font-semibold text-gray-700 mb-1.5">
              Notes <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              id="habit-notes"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Why does this habit matter to you?"
              rows={2}
              maxLength={300}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-gray-900
                placeholder-gray-400 text-sm resize-none focus:outline-none focus:ring-2
                focus:ring-accent-400 focus:border-transparent transition"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-3 rounded-xl border-2 border-gray-200 text-gray-600 font-semibold
                text-sm hover:bg-gray-50 transition-colors min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl bg-accent-500 text-white font-semibold text-sm
                hover:bg-accent-600 active:scale-95 transition-all shadow-sm shadow-accent-200 min-h-[44px]"
            >
              {isEdit ? 'Save Changes' : 'Add Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
