"""
INFRASTRUCTURE LAYER
SqliteHabitRepository — concrete implementation of HabitRepository.

Persistence boundary: all domain data is stored in SQLite.
Swapping this class (e.g. for PostgreSQL) requires no changes outside this file.

Schema:
  habits      (id, name, frequency, target_per_week, notes, created_at, archived)
  completions (id, habit_id, date, completed)
"""
from __future__ import annotations
import sqlite3
import uuid
from contextlib import contextmanager
from typing import List

from src.infrastructure.habit_repository import HabitRepository
from src.domain.habit import Habit
from src.domain.completion import Completion


class SqliteHabitRepository(HabitRepository):

    def __init__(self, db_path: str = "habits.db"):
        self._db_path = db_path
        self._init_db()

    # ── connection helper ────────────────────────────────────────────────────────

    @contextmanager
    def _connect(self):
        conn = sqlite3.connect(self._db_path)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA foreign_keys=ON")
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    # ── schema init ──────────────────────────────────────────────────────────────

    def _init_db(self):
        with self._connect() as conn:
            conn.executescript("""
                CREATE TABLE IF NOT EXISTS habits (
                    id              TEXT PRIMARY KEY,
                    name            TEXT NOT NULL,
                    frequency       TEXT NOT NULL CHECK(frequency IN ('daily','weekly')),
                    target_per_week INTEGER,
                    notes           TEXT DEFAULT '',
                    created_at      TEXT NOT NULL,
                    archived        INTEGER NOT NULL DEFAULT 0
                );

                CREATE TABLE IF NOT EXISTS completions (
                    id       TEXT PRIMARY KEY,
                    habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
                    date     TEXT NOT NULL,
                    completed INTEGER NOT NULL DEFAULT 1,
                    UNIQUE(habit_id, date)
                );
            """)

    # ── interface implementation ─────────────────────────────────────────────────

    def get_all(self) -> List[Habit]:
        with self._connect() as conn:
            rows = conn.execute("SELECT * FROM habits ORDER BY created_at ASC").fetchall()
        return [self._row_to_habit(r) for r in rows]

    def save(self, habit: Habit) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO habits (id, name, frequency, target_per_week, notes, created_at, archived)
                VALUES (:id, :name, :frequency, :target_per_week, :notes, :created_at, :archived)
                ON CONFLICT(id) DO UPDATE SET
                    name            = excluded.name,
                    frequency       = excluded.frequency,
                    target_per_week = excluded.target_per_week,
                    notes           = excluded.notes,
                    archived        = excluded.archived
                """,
                {
                    "id": habit.id,
                    "name": habit.name,
                    "frequency": habit.frequency,
                    "target_per_week": habit.target_per_week,
                    "notes": habit.notes,
                    "created_at": habit.created_at,
                    "archived": int(habit.archived),
                },
            )

    def delete(self, habit_id: str) -> None:
        with self._connect() as conn:
            # Completions are deleted by ON DELETE CASCADE
            conn.execute("DELETE FROM habits WHERE id = ?", (habit_id,))

    def get_completions(self, habit_id: str) -> List[Completion]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM completions WHERE habit_id = ? ORDER BY date ASC",
                (habit_id,),
            ).fetchall()
        return [self._row_to_completion(r) for r in rows]

    def set_completion(self, habit_id: str, date: str, completed: bool) -> None:
        with self._connect() as conn:
            existing = conn.execute(
                "SELECT id FROM completions WHERE habit_id = ? AND date = ?",
                (habit_id, date),
            ).fetchone()

            if existing:
                conn.execute(
                    "UPDATE completions SET completed = ? WHERE habit_id = ? AND date = ?",
                    (int(completed), habit_id, date),
                )
            else:
                conn.execute(
                    "INSERT INTO completions (id, habit_id, date, completed) VALUES (?, ?, ?, ?)",
                    (str(uuid.uuid4()), habit_id, date, int(completed)),
                )

    def clear_completions(self, habit_id: str) -> None:
        with self._connect() as conn:
            conn.execute("DELETE FROM completions WHERE habit_id = ?", (habit_id,))

    # ── row mappers ──────────────────────────────────────────────────────────────

    @staticmethod
    def _row_to_habit(row: sqlite3.Row) -> Habit:
        return Habit(
            id=row["id"],
            name=row["name"],
            frequency=row["frequency"],
            target_per_week=row["target_per_week"],
            notes=row["notes"] or "",
            created_at=row["created_at"],
            archived=bool(row["archived"]),
        )

    @staticmethod
    def _row_to_completion(row: sqlite3.Row) -> Completion:
        return Completion(
            id=row["id"],
            habit_id=row["habit_id"],
            date=row["date"],
            completed=bool(row["completed"]),
        )
