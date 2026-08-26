/**
 * PRESENTATION LAYER — Component
 * StreakBadge — displays current streak count with flame icon.
 * Zero business logic; purely presentational.
 */
export function StreakBadge({ current, longest, frequency }) {
  const isEmpty = current === 0;

  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold transition-all
          ${isEmpty
            ? 'bg-gray-100 text-gray-400'
            : 'bg-accent-100 text-accent-700'
          }`}
        title={`Current streak: ${current} ${frequency === 'daily' ? 'day(s)' : 'week(s)'}`}
      >
        <span className={`text-base ${isEmpty ? '' : 'animate-pulse'}`}>🔥</span>
        <span>{current}</span>
        <span className="text-xs font-normal opacity-70">
          {frequency === 'daily' ? 'd' : 'wk'}
        </span>
      </div>
      {longest > 0 && (
        <div
          className="flex items-center gap-1 text-xs text-gray-400"
          title={`Longest streak: ${longest} ${frequency === 'daily' ? 'day(s)' : 'week(s)'}`}
        >
          <span>🏆</span>
          <span>{longest}</span>
        </div>
      )}
    </div>
  );
}
