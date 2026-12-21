
from __future__ import annotations

from datetime import date, datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.auth_utils import get_current_user
from backend.database import get_db
from backend.helpers import calculate_plant_progress
from backend.models import GameState, Task, TaskHistory, User
from backend.schemas import (
    GameStateResponse,
    HistoryEntry,
    SetTaskCountRequest,
    TaskCreate,
    TaskResponse,
    TaskUpdate,
)

router = APIRouter(tags=["tasks"])

DEFAULT_TASK_COUNT = 5


def _today() -> date:
    return date.today()


def _history_key() -> str:
    return _today().strftime("%a %b %d %Y")


def _ensure_game_state(db: Session, user: User) -> GameState:
    if user.game_state is None:
        state = GameState(
            user_id=user.id,
            last_login_date=_history_key()
        )
        db.add(state)
        db.commit()
        db.refresh(state)
        user.game_state = state

    return user.game_state


def _placeholder_tasks(
    user_id: int,
    task_date: date,
    count: int
) -> List[Task]:
    return [
        Task(
            user_id=user_id,
            text=f"Task {i}",
            category="daily",
            sort_order=i - 1,
            task_date=task_date,
            completed=False,
        )
        for i in range(1, count + 1)
    ]


def _get_today_tasks(db: Session, user: User) -> List[Task]:
    return (
        db.query(Task)
        .filter(
            Task.user_id == user.id,
            Task.task_date == _today()
        )
        .order_by(Task.sort_order, Task.id)
        .all()
    )


def _ensure_today_tasks(
    db: Session,
    user: User,
    count: int = DEFAULT_TASK_COUNT
) -> List[Task]:
    tasks = _get_today_tasks(db, user)

    if tasks:
        return tasks

    tasks = _placeholder_tasks(user.id, _today(), count)

    db.add_all(tasks)
    db.commit()

    for task in tasks:
        db.refresh(task)

    _save_history(db, user, tasks)

    return tasks


def _save_history(
    db: Session,
    user: User,
    tasks: List[Task]
) -> None:
    snapshot = [
        {"text": task.text, "completed": task.completed}
        for task in tasks
    ]

    entry = (
        db.query(TaskHistory)
        .filter(
            TaskHistory.user_id == user.id,
            TaskHistory.history_date == _history_key()
        )
        .first()
    )

    payload = json_dumps(snapshot)

    if entry is None:
        db.add(
            TaskHistory(
                user_id=user.id,
                history_date=_history_key(),
                tasks_json=payload
            )
        )
    else:
        entry.tasks_json = payload

    db.commit()


def json_dumps(data: list) -> str:
    import json
    return json.dumps(data)


def _sync_plant_progress(
    db: Session,
    user: User,
    tasks: List[Task]
) -> GameState:
    state = _ensure_game_state(db, user)

    completed = sum(1 for task in tasks if task.completed)
    total = len(tasks)

    progress, growth_stage = calculate_plant_progress(
        completed,
        total
    )

    state.plant_progress = progress
    state.plant_growth_stage = growth_stage

    db.commit()
    db.refresh(state)

    return state


@router.get("/tasks", response_model=List[TaskResponse])
def list_tasks(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return _ensure_today_tasks(db, user)


@router.post("/tasks", response_model=TaskResponse)
def create_task(
    payload: TaskCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tasks = _ensure_today_tasks(db, user)

    text = payload.text.strip()

    if not text:
        raise HTTPException(
            status_code=400,
            detail="Task text is required"
        )

    task = Task(
        user_id=user.id,
        text=text,
        category=payload.category,
        sort_order=len(tasks),
        task_date=_today(),
    )

    db.add(task)
    db.commit()
    db.refresh(task)

    tasks = _get_today_tasks(db, user)

    _sync_plant_progress(db, user, tasks)
    _save_history(db, user, tasks)

    return task


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    payload: TaskUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = (
        db.query(Task)
        .filter(
            Task.id == task_id,
            Task.user_id == user.id,
            Task.task_date == _today()
        )
        .first()
    )

    if task is None:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    if payload.text is not None:
        cleaned = payload.text.strip()

        if cleaned:
            task.text = cleaned

    if payload.completed is not None:
        task.completed = payload.completed

    db.commit()
    db.refresh(task)

    tasks = _get_today_tasks(db, user)

    _sync_plant_progress(db, user, tasks)
    _save_history(db, user, tasks)

    return task


@router.delete("/tasks/{task_id}")
def delete_task(
    task_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = (
        db.query(Task)
        .filter(
            Task.id == task_id,
            Task.user_id == user.id,
            Task.task_date == _today()
        )
        .first()
    )

    if task is None:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    db.delete(task)
    db.commit()

    tasks = _get_today_tasks(db, user)

    _sync_plant_progress(db, user, tasks)
    _save_history(db, user, tasks)

    return {"ok": True}


@router.post(
    "/tasks/set-count",
    response_model=List[TaskResponse]
)
def set_task_count(
    payload: SetTaskCountRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    today = _today()

    db.query(Task).filter(
        Task.user_id == user.id,
        Task.task_date == today
    ).delete(synchronize_session=False)

    new_tasks = _placeholder_tasks(
        user.id,
        today,
        payload.count
    )

    db.add_all(new_tasks)

    state = _ensure_game_state(db, user)

    state.plant_progress = 0.0
    state.plant_growth_stage = 0

    db.commit()

    for task in new_tasks:
        db.refresh(task)

    _save_history(db, user, new_tasks)

    return new_tasks


@router.get("/game/state", response_model=GameStateResponse)
def get_game_state(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return _ensure_game_state(db, user)


@router.post(
    "/game/complete-day",
    response_model=GameStateResponse
)
def complete_day(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    tasks = _ensure_today_tasks(db, user)

    completed = sum(1 for task in tasks if task.completed)
    total = len(tasks)

    if total == 0 or completed < total:
        raise HTTPException(
            status_code=400,
            detail="Complete all tasks to finish the day"
        )

    state = _ensure_game_state(db, user)
    today_key = _history_key()

    if state.last_login_date != today_key:
        try:
            last = datetime.strptime(
                state.last_login_date,
                "%a %b %d %Y"
            ).date()

            days_diff = (_today() - last).days

            if days_diff == 1:
                state.streak += 1
            elif days_diff > 1:
                state.streak = 1
            elif state.streak == 0:
                state.streak = 1

        except ValueError:
            state.streak = max(1, state.streak)

    state.last_login_date = today_key
    state.total_tasks_completed += completed
    state.plant_growth_stage = 4
    state.plant_progress = 1.0
    state.longest_streak = max(
        state.longest_streak,
        state.streak
    )

    db.commit()
    db.refresh(state)

    return state


@router.get("/history")
def get_history(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    import json

    entries = (
        db.query(TaskHistory)
        .filter(TaskHistory.user_id == user.id)
        .all()
    )

    history: dict[str, List[HistoryEntry]] = {}

    for entry in entries:
        items = json.loads(entry.tasks_json or "[]")
        history[entry.history_date] = [
            HistoryEntry(**item) for item in items
        ]

    return history


@router.get("/history/{history_date}")
def get_history_for_date(
    history_date: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    import json

    entry = (
        db.query(TaskHistory)
        .filter(
            TaskHistory.user_id == user.id,
            TaskHistory.history_date == history_date
        )
        .first()
    )

    if entry is None:
        return []

    return json.loads(entry.tasks_json or "[]")
