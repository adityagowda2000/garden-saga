from __future__ import annotations

import json
import random
from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from backend.auth_utils import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from backend.database import get_db
from backend.models import GameState, PasswordReset, User, UserProfile
from backend.schemas import (
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _user_has_profile(user: User) -> bool:
    return user.profile is not None and bool(user.profile.name)


def _ensure_game_state(db: Session, user: User) -> GameState:
    if user.game_state is None:
        state = GameState(
            user_id=user.id,
            last_login_date=datetime.utcnow().strftime("%a %b %d %Y"),
        )
        db.add(state)
        db.commit()
        db.refresh(state)
        return state
    return user.game_state


@router.post("/register", response_model=TokenResponse)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(
        or_(User.username == payload.username, User.email == payload.email)
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Username or email already exists")

    user = User(
        username=payload.username,
        email=payload.email,
        phone=payload.phone,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    _ensure_game_state(db, user)

    token = create_access_token(user.id, user.username)
    return TokenResponse(
        access_token=token,
        username=user.username,
        has_profile=False,
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(
        or_(User.username == payload.username, User.email == payload.username)
    ).first()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid username or password")

    token = create_access_token(user.id, user.username)
    return TokenResponse(
        access_token=token,
        username=user.username,
        has_profile=_user_has_profile(user),
    )


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(
        or_(
            User.username == payload.contact,
            User.email == payload.contact,
            User.phone == payload.contact,
        )
    ).first()
    if user is None:
        raise HTTPException(status_code=404, detail="Account not found")

    code = str(random.randint(100000, 999999))
    db.query(PasswordReset).filter(PasswordReset.contact == payload.contact).delete()
    db.add(PasswordReset(contact=payload.contact, code=code))
    db.commit()
    return {"message": "Verification code sent", "demo_code": code}


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    reset = (
        db.query(PasswordReset)
        .filter(PasswordReset.contact == payload.contact, PasswordReset.code == payload.code)
        .order_by(PasswordReset.created_at.desc())
        .first()
    )
    if reset is None:
        raise HTTPException(status_code=400, detail="Invalid verification code")

    user = db.query(User).filter(
        or_(
            User.username == payload.contact,
            User.email == payload.contact,
            User.phone == payload.contact,
        )
    ).first()
    if user is None:
        raise HTTPException(status_code=404, detail="Account not found")

    user.password_hash = hash_password(payload.new_password)
    db.delete(reset)
    db.commit()
    return {"message": "Password reset successfully"}


@router.get("/me")
def get_me(user: User = Depends(get_current_user)):
    return {
        "username": user.username,
        "email": user.email,
        "has_profile": _user_has_profile(user),
    }
