/**
 * PRESENTATION LAYER — Component
 * HabitCard — displays one habit with its streak, 7-day dot strip,
 * complete-today button, and overflow menu (Edit / Archive / Reset).
 * Zero business logic.
 */
import { useState, useRef, useEffect } from 'react';
import { StreakBadge } from './StreakBadge.jsx';
import { WeeklyView } from './WeeklyView.jsx';

export function HabitCard({
  viewModel,       // HabitViewModel from useHabits
  onComplete,      // () => void
  onEdit,          // () => void
  onArchive,       // () => void
  onUnarchive,     // () => void
  onReset,         // () => void
  onDelete,        // () => void
}) {
  const { habit, currentStreak, longestStreak, weekDots, todayCompleted } = viewModel;
  const [menuOpen, setMenuOpen] = useState(false);
  const [completing, setCompleting] = useState(false);
  const menuRef = useRef(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  const handleComplete = () => {
    setCompleting(true);
    onComplete();
    setTimeout(() => setCompleting(false), 400);
  };

  return (
    <article
      className={`relative bg-white rounded-2xl border shadow-sm transition-all duration-300
        ${habit.archived ? 'opacity-70 border-gray-200' : 'border-gray-100 hover:shadow-md hover:-translate-y-0.5'}
        ${completing ? 'scale-[0.98]' : ''}`}
    >
      {/* Top row: name + overflow menu */}
      <div className="flex items-start justify-between px-5 pt-5 pb-3">
        <div className="flex-1 min-w-0 pr-2">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-gray-900 truncate">{habit.name}</h3>
            <span className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full
              ${habit.frequency === 'daily'
                ? 'bg-blue-50 text-blue-600'
                : 'bg-purple-50 text-purple-600'
              }`}>
              {habit.frequency === 'daily' ? 'Daily' : `${habit.targetPerWeek}×/wk`}
            </span>
          </div>
          {habit.notes && (
            <p className="text-xs text-gray-400 mt-0.5 truncate">{habit.notes}</p>
          )}
        </div>

        {/* Overflow menu */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen(v => !v)}
            className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400
              hover:bg-gray-100 hover:text-gray-700 transition-colors"
            aria-label="More options"
            aria-haspopup="true"
            aria-expanded={menuOpen}
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z"/>
            </svg>
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full mt-1 w-44 bg-white rounded-xl shadow-xl border
              border-gray-100 z-20 overflow-hidden animate-[fadeIn_0.1s_ease]">
              {!habit.archived && (
                <MenuButton
                  onClick={() => { setMenuOpen(false); onEdit(); }}
                  icon="✏️"
                  label="Edit"
                />
              )}
              {habit.archived ? (
                <MenuButton
                  onClick={() => { setMenuOpen(false); onUnarchive(); }}
                  icon="📂"
                  label="Unarchive"
                />
              ) : (
                <MenuButton
                  onClick={() => { setMenuOpen(false); onArchive(); }}
                  icon="🗄️"
                  label="Archive"
                />
              )}
              <MenuButton
                onClick={() => { setMenuOpen(false); onReset(); }}
                icon="🔄"
                label="Reset progress"
                className="text-amber-600"
              />
              <div className="border-t border-gray-100" />
              <MenuButton
                onClick={() => { setMenuOpen(false); onDelete(); }}
                icon="🗑️"
                label="Delete"
                className="text-red-500"
              />
            </div>
          )}
        </div>
      </div>

      {/* Streak badge */}
      <div className="px-5 pb-3">
        <StreakBadge
          current={currentStreak}
          longest={longestStreak}
          frequency={habit.frequency}
        />
      </div>

      {/* 7-day weekly view */}
      <div className="px-5 pb-4">
        <WeeklyView weekDots={weekDots} />
      </div>

      {/* Complete today button */}
      {!habit.archived && (
        <div className="px-5 pb-5">
          <button
            onClick={handleComplete}
            className={`w-full min-h-[44px] rounded-xl font-semibold text-sm transition-all duration-200
              flex items-center justify-center gap-2
              ${todayCompleted
                ? 'bg-accent-50 text-accent-600 border-2 border-accent-200 hover:bg-accent-100'
                : 'bg-accent-500 text-white hover:bg-accent-600 active:scale-95 shadow-sm shadow-accent-200'
              }`}
            aria-label={todayCompleted ? 'Mark as not done today' : 'Mark as done today'}
          >
            {todayCompleted ? (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Done today
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <circle cx="12" cy="12" r="9" />
                  <path strokeLinecap="round" d="M12 8v4m0 4h.01" />
                </svg>
                Mark complete
              </>
            )}
          </button>
        </div>
      )}
    </article>
  );
}

function MenuButton({ onClick, icon, label, className = '' }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium
        text-gray-700 hover:bg-gray-50 transition-colors text-left ${className}`}
    >
      <span className="text-base">{icon}</span>
      {label}
    </button>
  );
}
