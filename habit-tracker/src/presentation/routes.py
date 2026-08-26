"""
PRESENTATION LAYER
Flask Blueprint — HTTP routes only. Zero business logic.

All business decisions are delegated to HabitService.
Routes only: parse request → call service → serialise response.
"""
from __future__ import annotations
from flask import Blueprint, request, jsonify, current_app


habits_bp = Blueprint("habits", __name__, url_prefix="/api")


def _service():
    """Retrieve the HabitService injected via app config."""
    return current_app.config["HABIT_SERVICE"]


# ── Habits ───────────────────────────────────────────────────────────────────

@habits_bp.get("/habits")
def list_habits():
    """GET /api/habits?archived=false"""
    archived = request.args.get("archived", "false").lower() == "true"
    svc = _service()
    data = svc.get_archived_habits() if archived else svc.get_active_habits()
    return jsonify(data)


@habits_bp.post("/habits")
def create_habit():
    """POST /api/habits  { name, frequency, target_per_week?, notes? }"""
    body = request.get_json(force=True) or {}
    try:
        habit = _service().add_habit(
            name=body.get("name", ""),
            frequency=body.get("frequency", "daily"),
            target_per_week=body.get("target_per_week"),
            notes=body.get("notes", ""),
        )
        return jsonify(habit.to_dict()), 201
    except ValueError as e:
        return jsonify({"error": str(e)}), 400


@habits_bp.patch("/habits/<habit_id>")
def update_habit(habit_id: str):
    """PATCH /api/habits/:id  { name?, frequency?, target_per_week?, notes? }"""
    body = request.get_json(force=True) or {}
    try:
        habit = _service().edit_habit(
            habit_id=habit_id,
            name=body.get("name"),
            frequency=body.get("frequency"),
            target_per_week=body.get("target_per_week"),
            notes=body.get("notes"),
        )
        return jsonify(habit.to_dict())
    except LookupError as e:
        return jsonify({"error": str(e)}), 404
    except ValueError as e:
        return jsonify({"error": str(e)}), 400


@habits_bp.delete("/habits/<habit_id>")
def delete_habit(habit_id: str):
    """DELETE /api/habits/:id"""
    try:
        _service().delete_habit(habit_id)
        return "", 204
    except LookupError as e:
        return jsonify({"error": str(e)}), 404


# ── Completions ───────────────────────────────────────────────────────────────

@habits_bp.post("/habits/<habit_id>/complete")
def complete_today(habit_id: str):
    """POST /api/habits/:id/complete — toggle today's completion"""
    try:
        result = _service().complete_today(habit_id)
        return jsonify(result)
    except LookupError as e:
        return jsonify({"error": str(e)}), 404


# ── Archive / Reset ───────────────────────────────────────────────────────────

@habits_bp.post("/habits/<habit_id>/archive")
def archive_habit(habit_id: str):
    """POST /api/habits/:id/archive"""
    try:
        habit = _service().archive_habit(habit_id)
        return jsonify(habit.to_dict())
    except LookupError as e:
        return jsonify({"error": str(e)}), 404


@habits_bp.post("/habits/<habit_id>/unarchive")
def unarchive_habit(habit_id: str):
    """POST /api/habits/:id/unarchive"""
    try:
        habit = _service().unarchive_habit(habit_id)
        return jsonify(habit.to_dict())
    except LookupError as e:
        return jsonify({"error": str(e)}), 404


@habits_bp.post("/habits/<habit_id>/reset")
def reset_habit(habit_id: str):
    """POST /api/habits/:id/reset — clears all completions"""
    try:
        _service().reset_habit(habit_id)
        return jsonify({"ok": True})
    except LookupError as e:
        return jsonify({"error": str(e)}), 404
