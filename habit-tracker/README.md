# 📋 Habit Tracker

> **Track daily and weekly habits, visualise 7-day progress, and watch your streaks grow — built with Clean Architecture.**

---

## ✨ Features

| Feature | Details |
|---------|---------|
| **Add habits** | Name, frequency (daily / weekly), optional target per week, optional notes |
| **Complete today** | Idempotent toggle — clicking twice un-completes |
| **Streak tracking** | Current streak + all-time longest streak per habit |
| **Weekly view** | 7-day dot strip showing completion status for each day |
| **Weekly summary** | Progress bar + bar chart across all active habits |
| **Edit habit** | Update name, frequency, target, or notes at any time |
| **Archive / Unarchive** | Soft-archive preserves all completion history |
| **Reset progress** | Clears all completions while keeping the habit |
| **Delete habit** | Permanent removal of habit and all its completions |
| **Responsive UI** | Single-column on mobile, two-column grid on desktop |

---

## 🛠 Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| **Frontend** | React 18 (via ESM CDN) | No build step — `htm` replaces JSX |
| **Templating** | `htm` 3.1.1 (bound to `React.createElement`) | Tagged-template literals |
| **Styling** | Tailwind CSS (CDN) | Utility classes, no PostCSS build |
| **Backend** | Python 3.12 + Flask 2.x | Blueprint-based routing |
| **Database** | SQLite 3 (`sqlite3` stdlib) | WAL mode, foreign key enforcement |
| **CORS** | `flask-cors` | Allows cross-origin fetches during dev |
| **IDs** | `uuid.uuid4()` | All entity IDs are UUIDs |

---

## 🏛 Architecture

This project follows **Clean Architecture** with four strict layers. Each layer depends only inward — the domain has **zero outward dependencies**.

```
Presentation → Application → Domain ← Infrastructure
```

### Layer Responsibilities

| Layer | Location | Responsibility |
|-------|----------|---------------|
| **Domain** | `src/domain/` | Pure entities and business rules. No imports from other layers. |
| **Application** | `src/application/` | Use-cases. Depends on Domain entities and the `HabitRepository` interface only. No Flask/SQLite. |
| **Infrastructure** | `src/infrastructure/` | Concrete SQLite persistence. Implements the `HabitRepository` ABC. |
| **Presentation** | `src/presentation/` + `static/` | Flask routes (HTTP only) and React components/hooks. Zero business logic. |

### Architecture Diagram

![Clean Architecture Diagram](./docs/architecture-diagram.png)

> **Key invariant:** `src/domain/` must never import from `application/`, `infrastructure/`, or `presentation/`.

---

## 📁 Folder Structure

```
habit-tracker/
├── app.py                          ← Flask factory — wires all layers together
├── requirements.txt                ← flask, flask-cors
├── habits.db                       ← SQLite database (auto-created on first run)
│
├── static/
│   ├── index.html                  ← HTML shell + importmap (React, htm, Tailwind CDN)
│   └── app.js                      ← All React components & useHabits hook
│
└── src/
    ├── domain/
    │   ├── habit.py                ← Habit dataclass entity
    │   ├── completion.py           ← Completion dataclass entity
    │   └── streak_calculator.py   ← Pure streak logic (daily + weekly)
    │
    ├── application/
    │   └── habit_service.py        ← All use-cases (add, edit, complete, archive, reset, delete)
    │
    ├── infrastructure/
    │   ├── habit_repository.py     ← HabitRepository ABC (interface)
    │   └── sqlite_habit_repository.py  ← Concrete SQLite implementation
    │
    └── presentation/
        └── routes.py               ← Flask Blueprint — parse HTTP → call service → serialise JSON
```

---

## 🗂 Data Models

### `Habit`
> `src/domain/habit.py`

| Field | Type | Constraints |
|-------|------|-------------|
| `id` | `str` (UUID) | Required, unique |
| `name` | `str` | Required, non-empty |
| `frequency` | `"daily"` or `"weekly"` | Required |
| `created_at` | `str` (ISO-8601) | Set on creation |
| `target_per_week` | `int` or `None` | Required when `frequency="weekly"`, defaults to `1`; `None` for daily |
| `notes` | `str` | Optional, defaults to `""` |
| `archived` | `bool` | Defaults to `False` |

### `Completion`
> `src/domain/completion.py`

| Field | Type | Constraints |
|-------|------|-------------|
| `id` | `str` (UUID) | Required, unique |
| `habit_id` | `str` (UUID FK) | Required, must reference a `Habit` |
| `date` | `str` (YYYY-MM-DD) | Required, validated by regex |
| `completed` | `bool` | `True` = done, `False` = explicitly un-done |

### `HabitRepository` (Interface / ABC)
> `src/infrastructure/habit_repository.py`

| Method | Signature | Description |
|--------|-----------|-------------|
| `get_all` | `() -> List[Habit]` | Returns every habit (active + archived) |
| `save` | `(habit: Habit) -> None` | Create or update a habit record |
| `delete` | `(habit_id: str) -> None` | Remove habit and all its completions |
| `get_completions` | `(habit_id: str) -> List[Completion]` | All completion records for a habit |
| `set_completion` | `(habit_id, date, completed) -> None` | Upsert completion for `(habit_id, date)` |
| `clear_completions` | `(habit_id: str) -> None` | Delete all completions (used by reset) |

---

## 🖼 Screenshots

### Desktop — Habit List
![Desktop habit list](./screenshots/desktop-list.png)

### Add / Edit Form
![Add or edit habit form](./screenshots/add-edit-form.png)

### Mobile — Habit List
![Mobile habit list](./screenshots/mobile-list.png)

### Weekly Summary Panel
![Weekly summary bar chart](./screenshots/weekly-summary.png)

---

## 🚀 Setup & Running

### Prerequisites

| Requirement | Version |
|-------------|---------|
| Python | 3.10+ |
| pip | any recent |

### Installation

```bash
# 1. Clone the repo
git clone https://github.com/Kunal171205/Entrata_Second_round_TASK1.git
cd Entrata_Second_round_TASK1/habit-tracker

# 2. Install Python dependencies
pip install -r requirements.txt

# 3. Start the server
python app.py
```

The server starts at **http://localhost:5000**. The SQLite database (`habits.db`) is created automatically on first run.

> No Node.js, no npm install, no build step required. The frontend loads React 18 and Tailwind directly from CDN via ES module importmap.

---

## 🔌 API Reference

| Method | Endpoint | Body | Response |
|--------|----------|------|----------|
| `GET` | `/api/habits` | — | `200` — list of active habit view-models |
| `GET` | `/api/habits?archived=true` | — | `200` — list of archived habit view-models |
| `POST` | `/api/habits` | `{ name, frequency, target_per_week?, notes? }` | `201` — created `Habit` |
| `PATCH` | `/api/habits/:id` | `{ name?, frequency?, target_per_week?, notes? }` | `200` — updated `Habit` |
| `DELETE` | `/api/habits/:id` | — | `204` — no content |
| `POST` | `/api/habits/:id/complete` | — | `200` — `{ completed: bool, date: str }` |
| `POST` | `/api/habits/:id/archive` | — | `200` — updated `Habit` |
| `POST` | `/api/habits/:id/unarchive` | — | `200` — updated `Habit` |
| `POST` | `/api/habits/:id/reset` | — | `200` — `{ ok: true }` |

### View-Model Shape (GET `/api/habits`)

```json
{
  "habit": { "id": "...", "name": "Morning Run", "frequency": "daily", "..." },
  "current_streak": 5,
  "longest_streak": 12,
  "week_dots": [
    { "date": "2025-08-20", "completed": true }
  ],
  "today_completed": false
}
```

---

## 📐 Business Rules & Edge Cases

| Rule | Behaviour |
|------|-----------|
| **Empty name** | `ValueError` raised in both `Habit.__post_init__` and `HabitService.add_habit`; API returns `400` |
| **Invalid frequency** | `ValueError` — only `"daily"` or `"weekly"` accepted |
| **Daily + target_per_week** | `target_per_week` is forced to `None` for daily habits |
| **Weekly + no target** | `target_per_week` defaults to `1` if not supplied |
| **Complete toggle** | Completing an already-completed day toggles it back to `False` (idempotent) |
| **Daily streak gap** | Any gap > 1 day resets the current streak to `0`; longest is preserved |
| **Daily streak grace** | Streak is valid if last completion is today **or yesterday** (covers habits done before midnight) |
| **Weekly streak** | An ISO week is a "hit" only if `completions >= target_per_week`; consecutive hit-weeks form a streak |
| **Weekly streak gap** | A skipped week resets the current streak; longest is preserved |
| **Archive** | Soft-delete only — all completion history is retained |
| **Reset** | Deletes all `Completion` rows for a habit; the `Habit` row itself is untouched |
| **Delete** | Cascades to all `Completion` rows via `ON DELETE CASCADE` in SQLite |
| **Habit not found** | `LookupError` in service layer; API returns `404` |
| **SQLite concurrency** | WAL mode enabled; foreign keys enforced via `PRAGMA foreign_keys = ON` |
