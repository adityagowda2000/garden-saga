from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.auth_utils import get_current_user
from backend.database import get_db
from backend.models import Reflection, User
from backend.schemas import ReflectionCreate, ReflectionResponse

router = APIRouter(prefix="/reflections", tags=["reflections"])


@router.get("", response_model=list[ReflectionResponse])
def list_reflections(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(Reflection)
        .filter(Reflection.user_id == user.id)
        .order_by(Reflection.created_at.desc())
        .all()
    )
    return [
        ReflectionResponse(
            id=row.id,
            date=row.reflection_date,
            positive=row.positive,
            challenge=row.challenge,
            mood=row.mood,
            tomorrow=row.tomorrow,
        )
        for row in rows
    ]


@router.post("", response_model=ReflectionResponse)
def create_reflection(
    payload: ReflectionCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from datetime import datetime

    row = Reflection(
        user_id=user.id,
        reflection_date=datetime.utcnow().strftime("%a %b %d %Y"),
        positive=payload.positive,
        challenge=payload.challenge,
        mood=payload.mood,
        tomorrow=payload.tomorrow,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return ReflectionResponse(
        id=row.id,
        date=row.reflection_date,
        positive=row.positive,
        challenge=row.challenge,
        mood=row.mood,
        tomorrow=row.tomorrow,
    )
