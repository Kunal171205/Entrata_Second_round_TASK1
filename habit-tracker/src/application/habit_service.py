"""
APPLICATION LAYER
HabitService — all use-cases for the habit tracker.

Orchestrates domain entities via the HabitRepository interface.
Contains ALL business logic that spans multiple domain objects.
Zero Flask / HTTP / SQLite dependencies — those live in other layers.

Dependency direction: Application → Domain ← Infrastructure
(HabitService depends on HabitRepository interface only)
"""
from __future__ import annotations
import uuid
from datetime import date, timedelta
from typing import List, Optional

from src.domain.habit import Habit
from src.domain.streak_calculator import StreakCalculator
from src.infrastructure.habit_repository import HabitRepository


class HabitService:

    def __init__(self, repository: HabitRepository):
        self._repo = repository

    # ── helpers ──────────────────────────────────────────────────────────────────

    @staticmethod
    def _today() -> str:
        return date.today().isoformat()

    # ── use-cases ────────────────────────────────────────────────────────────────

    def add_habit(self, name: str, frequency: str,
                  target_per_week: Optional[int] = None,
                  notes: str = "") -> Habit:
        """Add a new habit. Raises ValueError if name is empty."""
        if not name or not name.strip():
            raise ValueError("Habit name cannot be empty")

        habit = Habit(
            id=str(uuid.uuid4()),
            name=name.strip(),
            frequency=frequency,
            target_per_week=target_per_week if frequency == "weekly" else None,
            notes=notes.strip(),
            created_at=date.today().isoformat() + "T00:00:00",
            archived=False,
        )
        self._repo.save(habit)
        return habit

    def edit_habit(self, habit_id: str, name: Optional[str] = None,
                   frequency: Optional[str] = None,
                   target_per_week: Optional[int] = None,
                   notes: Optional[str] = None) -> Habit:
        """Edit a habit's mutable fields. Raises ValueError / LookupError."""
        existing = self._get_or_raise(habit_id)

        new_name = name.strip() if name is not None else existing.name
        if not new_name:
            raise ValueError("Habit name cannot be empty")

        new_frequency = frequency if frequency is not None else existing.frequency
        new_target = (
            (target_per_week if target_per_week is not None else (existing.target_per_week or 1))
            if new_frequency == "weekly"
            else None
        )

        updated = Habit(
            id=existing.id,
            name=new_name,
            frequency=new_frequency,
            target_per_week=new_target,
            notes=notes.strip() if notes is not None else existing.notes,
            created_at=existing.created_at,
            archived=existing.archived,
        )
        self._repo.save(updated)
        return updated

    def complete_today(self, habit_id: str) -> dict:
        """
        Toggle today's completion for a habit.
        Completing twice = uncomplete (idempotent toggle).
        Returns {"completed": bool, "date": str}
        """
        today = self._today()
        completions = self._repo.get_completions(habit_id)
        existing = next((c for c in completions if c.date == today), None)
        new_completed = not existing.completed if existing else True
        self._repo.set_completion(habit_id, today, new_completed)
        return {"completed": new_completed, "date": today}

    def archive_habit(self, habit_id: str) -> Habit:
        """Archive a habit (keeps all completion history)."""
        existing = self._get_or_raise(habit_id)
        updated = Habit(**{**existing.to_dict(), "archived": True})
        self._repo.save(updated)
        return updated

    def unarchive_habit(self, habit_id: str) -> Habit:
        """Restore an archived habit."""
        existing = self._get_or_raise(habit_id)
        updated = Habit(**{**existing.to_dict(), "archived": False})
        self._repo.save(updated)
        return updated

    def reset_habit(self, habit_id: str) -> None:
        """Reset progress — clears all completions but keeps the habit."""
        self._get_or_raise(habit_id)
        self._repo.clear_completions(habit_id)

    def delete_habit(self, habit_id: str) -> None:
        """Permanently delete a habit and all its completions."""
        self._repo.delete(habit_id)

    def get_active_habits(self) -> List[dict]:
        """Return active habits with enriched streak + weekly-dot data."""
        return self._build_view_models(archived=False)

    def get_archived_habits(self) -> List[dict]:
        """Return archived habits with enriched streak + weekly-dot data."""
        return self._build_view_models(archived=True)

    def get_last_7_days(self) -> List[str]:
        """Return last 7 YYYY-MM-DD strings (today last)."""
        today = date.today()
        return [(today - timedelta(days=i)).isoformat() for i in range(6, -1, -1)]

    # ── private ──────────────────────────────────────────────────────────────────

    def _get_or_raise(self, habit_id: str) -> Habit:
        habits = self._repo.get_all()
        found = next((h for h in habits if h.id == habit_id), None)
        if not found:
            raise LookupError(f"Habit {habit_id!r} not found")
        return found

    def _build_view_models(self, archived: bool) -> List[dict]:
        today = self._today()
        last_7 = self.get_last_7_days()
        habits = [h for h in self._repo.get_all() if h.archived == archived]

        result = []
        for habit in habits:
            all_completions = self._repo.get_completions(habit.id)
            completed_dates = [c.date for c in all_completions if c.completed]
            completion_map = {c.date: c.completed for c in all_completions}

            if habit.frequency == "daily":
                streak = StreakCalculator.daily(completed_dates, today)
            else:
                streak = StreakCalculator.weekly(
                    completed_dates, habit.target_per_week or 1, today
                )

            week_dots = [
                {"date": d, "completed": bool(completion_map.get(d, False))}
                for d in last_7
            ]

            result.append({
                "habit": habit.to_dict(),
                "current_streak": streak["current"],
                "longest_streak": streak["longest"],
                "week_dots": week_dots,
                "today_completed": bool(completion_map.get(today, False)),
            })

        return result
