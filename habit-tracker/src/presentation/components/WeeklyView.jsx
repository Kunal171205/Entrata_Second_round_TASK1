/**
 * PRESENTATION LAYER — Component
 * WeeklyView — 7-day dot strip showing completion status.
 * Zero business logic; purely presentational.
 *
 * @param {{ weekDots: { date: string, completed: boolean }[] }} props
 */
export function WeeklyView({ weekDots }) {
  const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  return (
    <div className="flex items-end gap-1.5" aria-label="Last 7 days completion">
      {weekDots.map(({ date, completed }) => {
        const d = new Date(date + 'T00:00:00');
        const dayLabel = DAY_LABELS[d.getDay()];
        const isToday = date === weekDots[weekDots.length - 1].date;

        return (
          <div key={date} className="flex flex-col items-center gap-1">
            <div
              className={`w-7 h-7 rounded-full border-2 transition-all duration-300 flex items-center justify-center
                ${completed
                  ? 'bg-accent-500 border-accent-500 shadow-sm shadow-accent-200'
                  : isToday
                  ? 'border-accent-400 border-dashed bg-transparent'
                  : 'border-gray-200 bg-gray-50'
                }`}
              title={`${date}: ${completed ? 'Completed' : 'Not completed'}`}
            >
              {completed && (
                <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>
            <span className={`text-[10px] font-medium ${isToday ? 'text-accent-500' : 'text-gray-400'}`}>
              {dayLabel}
            </span>
          </div>
        );
      })}
    </div>
  );
}
