
from __future__ import annotations

from datetime import date
from typing import Optional


def calculate_age(birthdate_str: str, today: Optional[date] = None) -> int:
    if not birthdate_str:
        return 0

    today = today or date.today()
    born = date.fromisoformat(birthdate_str)

    age = today.year - born.year

    if (today.month, today.day) < (born.month, born.day):
        age -= 1

    return age


def validate_birthdate(
    birthdate_str: str,
    min_age: int = 13,
    max_age: int = 120
) -> None:
    born = date.fromisoformat(birthdate_str)

    if born > date.today():
        raise ValueError("Birthdate cannot be in the future")

    age = calculate_age(birthdate_str)

    if age < min_age or age > max_age:
        raise ValueError(
            f"Age must be between {min_age} and {max_age}"
        )


def calculate_plant_progress(
    completed_tasks: int,
    total_tasks: int
):
    if total_tasks <= 0:
        return 0.0, 0

    progress = completed_tasks / total_tasks
    progress = max(0.0, min(1.0, progress))

    growth_stage = min(4, int(progress * 5))

    return round(progress, 2), growth_stage