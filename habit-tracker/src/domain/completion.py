"""
DOMAIN LAYER
Completion entity — records one habit completion on one date.
Zero outward dependencies.
"""
from __future__ import annotations
from dataclasses import dataclass, asdict
import re


@dataclass
class Completion:
    id: str
    habit_id: str
    date: str        # YYYY-MM-DD
    completed: bool

    def __post_init__(self):
        if not self.habit_id:
            raise ValueError("Completion requires a habit_id")
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", self.date):
            raise ValueError("Completion requires a YYYY-MM-DD date")

    def to_dict(self) -> dict:
        return asdict(self)

    @staticmethod
    def from_dict(d: dict) -> "Completion":
        return Completion(
            id=d["id"],
            habit_id=d["habit_id"],
            date=d["date"],
            completed=bool(d["completed"]),
        )
