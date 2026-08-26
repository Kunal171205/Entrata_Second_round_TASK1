**Initial Prompt :**

Build a web app called Habit Tracker.
Tech stack: React 18 + Vite + Tailwind CSS, plain JS classes for all domain/business logic, localStorage as the only persistence layer (no backend).

**Architecture: Clean Architecture, 4 layers, strict OOP modular design**
- domain — entities & rules only: Habit, Completion, StreakCalculator
- application — use-cases: HabitService (add / edit / complete / archive / reset)
- infrastructure — LocalStorageHabitRepository implementing a HabitRepository interface — this is the database boundary
- presentation — React components + hooks only; no business logic allowed here

Dependency direction: presentation → application → domain ← infrastructure (domain has zero outward dependencies).

Required deliverable: a clean architecture diagram (Mermaid or ASCII) showing these 4 layers and the dependency direction, placed before the code.

Structure (multi-file):
```
habit-tracker/
├── index.html
├── package.json / vite.config.js / tailwind.config.js
└── src/
    ├── domain/
    │   ├── Habit.js
    │   ├── Completion.js
    │   └── StreakCalculator.js
    ├── application/
    │   └── HabitService.js
    ├── infrastructure/
    │   ├── HabitRepository.js          (interface)
    │   └── LocalStorageHabitRepository.js
    ├── presentation/
    │   ├── components/ (HabitCard.jsx, HabitForm.jsx, StreakBadge.jsx, WeeklyView.jsx)
    │   └── hooks/useHabits.js
    ├── App.jsx
    └── main.jsx
```

SCOPE

Must-have (priority order): add habit (name, frequency daily/weekly, optional notes) → on   e -tap complete today → streak calc (current + longest) → weekly view (last 7 days/habit) → edit habit → archive/reset habit → persist via repository across refresh → responsive (phone + desktop).

Out of scope: real push notifications, auth, backend/sync, charting libs, dark mode.

Definition of done: add → complete across days → correct streak → refresh → identical state, on mobile + desktop widths.

DATA MODEL (Domain Classes = the schema)

- `Habit`: id, name, frequency ("daily"|"weekly"), targetPerWeek?, notes?, createdAt, archived
- `Completion`: id, habitId, date (YYYY-MM-DD), completed
- Relationship: `Habit` 1—* `Completion`

`HabitRepository` (interface): `getAll()`, `save(habit)`, `delete(id)`, `getCompletions(habitId)`, `setCompletion(habitId, date, completed)`
`LocalStorageHabitRepository`: implements it, JSON-serialized under fixed keys `habits` / `completions` — one clear, swappable persistence boundary.

Business rules:
- Empty name rejected, no crash
- Toggling same day twice = uncompletes it (no double count)
- Daily streak = consecutive completed days ending today/last completion; any gap resets to 0
- Weekly streak = consecutive weeks meeting `targetPerWeek`
- Archive keeps history; reset clears only that habit's completions
- Missing/empty localStorage → empty state, not an error

INTERFACE

UI: header + Add Habit button; habit cards (name, streak badge, 7-day dot strip, complete-today tap target); Add/Edit form (modal/sheet); overflow menu (Edit / Archive / Reset); weekly summary panel.
Style: minimal, one accent color, rounded cards, ≥44px tap targets. Tailwind only, no component kit.

CONSTRAINTS

Libraries: react, react-dom, vite, tailwindcss; crypto.randomUUID() for ids.
Banned: backend framework, Redux, charting libraries.
Auth: none. Scale: none specific. Deploy: local (`npm run dev`), buildable for static hosting.
No placeholders/TODOs/stubs — fully working code only.
**Enforce the layer boundary: presentation layer contains zero business logic.**

OUTPUT FORMAT
Deliver as: downloadable files, with the clean architecture diagram first, then code.
Alongside code: brief setup instructions only — nothing else.

AMBIGUITY HANDLING
Make the most reasonable assumption and proceed.



**SECOND PROMPT :**
Thank you the base project but there are some issues in the code which maybe breaks the code. 
So what actually happens in current code: When the run server get started the web UI get only white screen bcoz of some api is not get connected some ui problem. 
Your task is to check to whole code find the bug and resolve the issue. Deliverables: The working UI with everything working properly 


**THIRD PROMPT:**
So as the bug is solved. I have one more task for you. 
Here you have to behave like Quality Engineer/Test Engineer Who check the whole integrity and working on the project and is it deliverable for deployment phase.
So you have to use the scratchpad and run this project in you scratchpad and check the code 
First do the unit testing then do the module testing and after No bugs found. Finally do the overall integrity test. 


**FOURTH PROMPT:**
Generate a clean architecture diagram (Mermaid) for this Habit Tracker project.
REQUIREMENTS
Show all 4 layers as distinct boxes/groups: presentation, application, domain, infrastructure
List key classes inside each layer's box
Arrows must show dependency direction only: presentation → application → domain ← infrastructure
Domain must have zero outgoing arrows (no outward dependencies)
Use Mermaid graph TD (or flowchart TD) syntax so it renders directly
CONSTRAINTS
One diagram only, no extra commentary
Match class/file names exactly as in the pasted code


**FINAL ONE:**
Generate a polished `README.md` for this Habit Tracker project (React + Vite + Tailwind, Clean Architecture
REQUIREMENTS
Include, in order: title + tagline, features list, tech stack table, architecture explanation (4 layers + dependency direction) with an image placeholder for a diagram I'll add later, folder structure tree, data model tables (Habit, Completion, HabitRepository), a screenshots section with placeholders (desktop list, add/edit form, mobile list, weekly summary), setup instructions, business rules/edge cases.
CONSTRAINTS
- One file: `README.md`
- Only document what's in the pasted code — no invented features
- Use real relative image paths (`./docs/architecture-diagram.png`, `./screenshots/...png`)
- Tables/lists over prose

