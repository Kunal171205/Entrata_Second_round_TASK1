"""
DOMAIN LAYER
Habit entity — pure data class, zero outward dependencies.
"""
from __future__ import annotations
from dataclasses import dataclass, field, asdict
from datetime import datetime
from typing import Literal, Optional


@dataclass
class Habit:
    id: str
    name: str
    frequency: Literal["daily", "weekly"]
    created_at: str                       # ISO-8601 string
    target_per_week: Optional[int] = None
    notes: str = ""
    archived: bool = False

    def __post_init__(self):
        if not self.name or not self.name.strip():
            raise ValueError("Habit name cannot be empty")
        if self.frequency not in ("daily", "weekly"):
            raise ValueError('frequency must be "daily" or "weekly"')
        if self.frequency == "weekly" and self.target_per_week is None:
            self.target_per_week = 1
        if self.frequency == "daily":
            self.target_per_week = None

    def to_dict(self) -> dict:
        return asdict(self)

    @staticmethod
    def from_dict(d: dict) -> "Habit":
        return Habit(
            id=d["id"],
            name=d["name"],
            frequency=d["frequency"],
            created_at=d["created_at"],
            target_per_week=d.get("target_per_week"),
            notes=d.get("notes", ""),
            archived=bool(d.get("archived", False)),
        )
