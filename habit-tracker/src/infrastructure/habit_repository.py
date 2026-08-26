"""
INFRASTRUCTURE LAYER
HabitRepository — abstract base class (interface).
All methods raise NotImplementedError to enforce contract on implementors.

Dependency direction: Application depends on THIS interface.
Infrastructure provides the concrete implementation.
Domain has zero knowledge of this file.
"""
from __future__ import annotations
from abc import ABC, abstractmethod
from typing import List

from src.domain.habit import Habit
from src.domain.completion import Completion


class HabitRepository(ABC):

    @abstractmethod
    def get_all(self) -> List[Habit]:
        """Return every Habit (active and archived)."""
        raise NotImplementedError

    @abstractmethod
    def save(self, habit: Habit) -> None:
        """Create or update a Habit record."""
        raise NotImplementedError

    @abstractmethod
    def delete(self, habit_id: str) -> None:
        """Remove a Habit and all its Completions."""
        raise NotImplementedError

    @abstractmethod
    def get_completions(self, habit_id: str) -> List[Completion]:
        """Return all Completion records for the given habit."""
        raise NotImplementedError

    @abstractmethod
    def set_completion(self, habit_id: str, date: str, completed: bool) -> None:
        """Upsert a completion record for (habit_id, date)."""
        raise NotImplementedError

    @abstractmethod
    def clear_completions(self, habit_id: str) -> None:
        """Delete all completions for a habit (used for 'reset')."""
        raise NotImplementedError
