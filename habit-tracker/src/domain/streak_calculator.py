"""
DOMAIN LAYER
StreakCalculator — pure business logic for computing streaks.
Accepts plain data only; zero outward dependencies.
"""
from __future__ import annotations
from datetime import date, timedelta
from typing import List
import math


class StreakCalculator:
    """Static methods only — no state, no dependencies."""

    @staticmethod
    def daily(completed_dates: List[str], today: str) -> dict:
        """
        Compute current and longest streak for a DAILY habit.

        Current streak: consecutive completed days ending today or yesterday.
        Any gap resets to 0.

        Args:
            completed_dates: List of YYYY-MM-DD strings where completed=True
            today:           YYYY-MM-DD string for "today"
        Returns:
            {"current": int, "longest": int}
        """
        if not completed_dates:
            return {"current": 0, "longest": 0}

        # Deduplicate and sort
        dates = sorted({date.fromisoformat(d) for d in completed_dates})
        today_date = date.fromisoformat(today)

        # --- longest streak (any window) ---
        longest = 1
        run = 1
        for i in range(1, len(dates)):
            if dates[i] - dates[i - 1] == timedelta(days=1):
                run += 1
                longest = max(longest, run)
            else:
                run = 1

        # --- current streak (must end today or yesterday) ---
        last = dates[-1]
        diff = (today_date - last).days

        if diff > 1:
            return {"current": 0, "longest": longest}

        current = 1
        for i in range(len(dates) - 2, -1, -1):
            if dates[i + 1] - dates[i] == timedelta(days=1):
                current += 1
            else:
                break

        return {"current": current, "longest": longest}

    @staticmethod
    def weekly(completed_dates: List[str], target_per_week: int, today: str) -> dict:
        """
        Compute current and longest streak for a WEEKLY habit.

        An ISO week counts as a "hit" if completions >= target_per_week.
        Consecutive hit-weeks form a streak.

        Args:
            completed_dates:  List of YYYY-MM-DD strings where completed=True
            target_per_week:  Minimum completions per ISO week
            today:            YYYY-MM-DD string
        Returns:
            {"current": int, "longest": int}
        """
        if not completed_dates:
            return {"current": 0, "longest": 0}

        target = target_per_week or 1

        # Group by ISO year-week
        week_counts: dict[tuple, int] = {}
        for ds in completed_dates:
            d = date.fromisoformat(ds)
            iso = d.isocalendar()  # (year, week, weekday)
            key = (iso[0], iso[1])
            week_counts[key] = week_counts.get(key, 0) + 1

        # Weeks that met the target
        hit_weeks = sorted(k for k, count in week_counts.items() if count >= target)

        if not hit_weeks:
            return {"current": 0, "longest": 0}

        def weeks_diff(a: tuple, b: tuple) -> int:
            """Difference in weeks between two (year, week) tuples."""
            # Convert to date of Monday of that ISO week
            def iso_to_date(yw):
                y, w = yw
                # Jan 4 is always in week 1 of its year (ISO standard)
                jan4 = date(y, 1, 4)
                start = jan4 - timedelta(days=jan4.weekday())  # Monday of week 1
                return start + timedelta(weeks=w - 1)

            da, db = iso_to_date(a), iso_to_date(b)
            return round((db - da).days / 7)

        # --- longest streak ---
        longest = 1
        run = 1
        for i in range(1, len(hit_weeks)):
            if weeks_diff(hit_weeks[i - 1], hit_weeks[i]) == 1:
                run += 1
                longest = max(longest, run)
            else:
                run = 1

        # --- current streak ---
        today_date = date.fromisoformat(today)
        today_iso = today_date.isocalendar()
        current_week = (today_iso[0], today_iso[1])
        last_hit = hit_weeks[-1]
        diff = weeks_diff(last_hit, current_week)

        if diff > 1:
            return {"current": 0, "longest": longest}

        current = 1
        for i in range(len(hit_weeks) - 2, -1, -1):
            if weeks_diff(hit_weeks[i], hit_weeks[i + 1]) == 1:
                current += 1
            else:
                break

        return {"current": current, "longest": longest}
