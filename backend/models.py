from __future__ import annotations

from datetime import date, datetime
from typing import List, Optional

from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    username: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    phone: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    profile: Mapped[Optional["UserProfile"]] = relationship(back_populates="user", uselist=False)
    game_state: Mapped[Optional["GameState"]] = relationship(back_populates="user", uselist=False)
    tasks: Mapped[List["Task"]] = relationship(back_populates="user")
    reflections: Mapped[List["Reflection"]] = relationship(back_populates="user")
    history_entries: Mapped[List["TaskHistory"]] = relationship(back_populates="user")
    admin_data: Mapped[Optional["AdminData"]] = relationship(back_populates="user", uselist=False)


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    name: Mapped[str] = mapped_column(String(120), default="")
    birthdate: Mapped[str] = mapped_column(String(10), default="")
    age: Mapped[int] = mapped_column(Integer, default=0)
    interests: Mapped[str] = mapped_column(Text, default="[]")
    goal_time: Mapped[str] = mapped_column(String(64), default="")
    goals: Mapped[str] = mapped_column(Text, default="")
    garden_type: Mapped[str] = mapped_column(String(32), default="flower")

    user: Mapped["User"] = relationship(back_populates="profile")


class GameState(Base):
    __tablename__ = "game_states"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    streak: Mapped[int] = mapped_column(Integer, default=0)
    longest_streak: Mapped[int] = mapped_column(Integer, default=0)
    total_tasks_completed: Mapped[int] = mapped_column(Integer, default=0)
    total_plants_grown: Mapped[int] = mapped_column(Integer, default=1)
    garden_level: Mapped[int] = mapped_column(Integer, default=1)
    last_login_date: Mapped[str] = mapped_column(String(32), default="")
    plant_growth_stage: Mapped[int] = mapped_column(Integer, default=0)
    plant_progress: Mapped[float] = mapped_column(Float, default=0.0)

    user: Mapped["User"] = relationship(back_populates="game_state")


class Task(Base):
    __tablename__ = "tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    text: Mapped[str] = mapped_column(String(500))
    completed: Mapped[bool] = mapped_column(Boolean, default=False)
    category: Mapped[str] = mapped_column(String(64), default="daily")
    sort_order: Mapped[int] = mapped_column(Integer, default=0)
    task_date: Mapped[date] = mapped_column(Date, index=True)

    user: Mapped["User"] = relationship(back_populates="tasks")


class Reflection(Base):
    __tablename__ = "reflections"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    reflection_date: Mapped[str] = mapped_column(String(32))
    positive: Mapped[str] = mapped_column(Text)
    challenge: Mapped[str] = mapped_column(Text)
    mood: Mapped[str] = mapped_column(String(32), default="peaceful")
    tomorrow: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    user: Mapped["User"] = relationship(back_populates="reflections")


class TaskHistory(Base):
    __tablename__ = "task_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    history_date: Mapped[str] = mapped_column(String(32), index=True)
    tasks_json: Mapped[str] = mapped_column(Text, default="[]")

    user: Mapped["User"] = relationship(back_populates="history_entries")


class AdminData(Base):
    __tablename__ = "admin_data"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    data_json: Mapped[str] = mapped_column(Text, default="{}")

    user: Mapped["User"] = relationship(back_populates="admin_data")


class PasswordReset(Base):
    __tablename__ = "password_resets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    contact: Mapped[str] = mapped_column(String(255), index=True)
    code: Mapped[str] = mapped_column(String(8))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
