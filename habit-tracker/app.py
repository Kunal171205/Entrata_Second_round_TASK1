"""
Habit Tracker — Flask application entry point.

Wires together all four Clean Architecture layers:
  Presentation (Flask routes)
    → Application (HabitService)
      → Domain (Habit, Completion, StreakCalculator)
        ← Infrastructure (SqliteHabitRepository)
"""
from flask import Flask, send_from_directory
from flask_cors import CORS

from src.application.habit_service import HabitService
from src.infrastructure.sqlite_habit_repository import SqliteHabitRepository
from src.presentation.routes import habits_bp

import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")


def create_app(db_path: str = "habits.db") -> Flask:
    app = Flask(__name__, static_folder=None)
    CORS(app)

    # ── Dependency injection ─────────────────────────────────────────────────────
    repository = SqliteHabitRepository(db_path=db_path)
    service = HabitService(repository)
    app.config["HABIT_SERVICE"] = service

    # ── Register blueprints ──────────────────────────────────────────────────────
    app.register_blueprint(habits_bp)

    # ── Serve static frontend ────────────────────────────────────────────────────
    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_frontend(path):
        if path and os.path.exists(os.path.join(STATIC_DIR, path)):
            return send_from_directory(STATIC_DIR, path)
        return send_from_directory(STATIC_DIR, "index.html")

    return app


if __name__ == "__main__":
    app = create_app()
    print("\n  >> Habit Tracker running at http://localhost:5000\n")
    app.run(debug=True, host="0.0.0.0", port=5000)
