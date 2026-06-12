from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.config import settings
from backend.database import get_db
from backend.models import AdminData, User
from backend.schemas import AdminDataUpdate, AdminLoginRequest, AdminUserSummary

router = APIRouter(prefix="/admin", tags=["admin"])


def _verify_admin(password: str) -> None:
    if password != settings.admin_password:
        raise HTTPException(status_code=401, detail="Invalid admin password")


@router.post("/login")
def admin_login(payload: AdminLoginRequest):
    _verify_admin(payload.password)
    return {"ok": True}


@router.get("/users", response_model=list[AdminUserSummary])
def list_users(password: str, db: Session = Depends(get_db)):
    _verify_admin(password)
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [
        AdminUserSummary(
            username=user.username,
            email=user.email,
            name=user.profile.name if user.profile else None,
            registered_date=user.created_at.isoformat(),
        )
        for user in users
    ]


@router.get("/user/{username}")
def get_user_admin_data(username: str, password: str, db: Session = Depends(get_db)):
    _verify_admin(password)
    user = db.query(User).filter(User.username == username).first()
    if user is None:
        return None
    if user.admin_data is None:
        return {}
    return json.loads(user.admin_data.data_json or "{}")


@router.put("/user/{username}")
def update_user_admin_data(
    username: str,
    payload: AdminDataUpdate,
    password: str,
    db: Session = Depends(get_db),
):
    _verify_admin(password)
    user = db.query(User).filter(User.username == username).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if user.admin_data is None:
        user.admin_data = AdminData(user_id=user.id, data_json=json.dumps(payload.data))
        db.add(user.admin_data)
    else:
        user.admin_data.data_json = json.dumps(payload.data)
    db.commit()
    return {"ok": True}
