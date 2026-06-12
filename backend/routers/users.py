from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.auth_utils import get_current_user
from backend.database import get_db
from backend.helpers import calculate_age, validate_birthdate
from backend.models import AdminData, User, UserProfile
from backend.schemas import UserProfileResponse, UserProfileUpdate

router = APIRouter(prefix="/users", tags=["users"])


def _profile_to_response(user: User) -> UserProfileResponse:
    profile = user.profile
    interests = json.loads(profile.interests) if profile and profile.interests else []
    birthdate = profile.birthdate if profile else ""
    age = calculate_age(birthdate) if birthdate else (profile.age if profile else 0)
    return UserProfileResponse(
        username=user.username,
        email=user.email,
        name=profile.name if profile else "",
        birthdate=birthdate,
        age=age,
        interests=interests,
        goal_time=profile.goal_time if profile else "",
        goals=profile.goals if profile else "",
        garden_type=profile.garden_type if profile else "",
    )


@router.get("/me", response_model=UserProfileResponse)
def get_profile(user: User = Depends(get_current_user)):
    return _profile_to_response(user)


@router.put("/me", response_model=UserProfileResponse)
def update_profile(
    payload: UserProfileUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        validate_birthdate(payload.birthdate)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    age = calculate_age(payload.birthdate)

    if user.profile is None:
        user.profile = UserProfile(user_id=user.id)
        db.add(user.profile)

    user.profile.name = payload.name.strip()
    user.profile.birthdate = payload.birthdate
    user.profile.age = age
    user.profile.interests = json.dumps(payload.interests)
    user.profile.goal_time = payload.goal_time.strip()
    user.profile.goals = payload.goals.strip()
    user.profile.garden_type = payload.garden_type

    admin_payload = {
        "name": user.profile.name,
        "birthdate": user.profile.birthdate,
        "age": age,
        "interests": payload.interests,
        "goal_time": user.profile.goal_time,
        "goals": user.profile.goals,
        "garden_type": user.profile.garden_type,
    }
    if user.admin_data is None:
        user.admin_data = AdminData(user_id=user.id, data_json=json.dumps(admin_payload))
        db.add(user.admin_data)
    else:
        user.admin_data.data_json = json.dumps(admin_payload)

    db.commit()
    db.refresh(user)
    return _profile_to_response(user)
