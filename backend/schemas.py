from __future__ import annotations

from typing import Dict, List, Optional

from pydantic import BaseModel, EmailStr, Field


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    username: str
    has_profile: bool


class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=64)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    phone: Optional[str] = None


class LoginRequest(BaseModel):
    username: str
    password: str


class ForgotPasswordRequest(BaseModel):
    contact: str


class ResetPasswordRequest(BaseModel):
    contact: str
    code: str
    new_password: str = Field(min_length=6, max_length=128)


class UserProfileResponse(BaseModel):
    username: str
    email: str
    name: str
    birthdate: str
    age: int
    interests: List[str]
    goal_time: str
    goals: str
    garden_type: str = "flower"

    model_config = {"from_attributes": True}


class UserProfileUpdate(BaseModel):
    name: str
    birthdate: str
    interests: List[str] = Field(min_length=1)
    goal_time: str
    goals: str
    garden_type: str = "flower"


class TaskResponse(BaseModel):
    id: int
    text: str
    completed: bool
    category: str

    model_config = {"from_attributes": True}


class TaskCreate(BaseModel):
    text: str = Field(min_length=1, max_length=500)
    category: str = "custom"


class TaskUpdate(BaseModel):
    text: Optional[str] = None
    completed: Optional[bool] = None


class SetTaskCountRequest(BaseModel):
    count: int = Field(ge=1, le=50)


class GameStateResponse(BaseModel):
    streak: int
    longest_streak: int
    total_tasks_completed: int
    total_plants_grown: int
    garden_level: int
    last_login_date: str
    plant_growth_stage: int
    plant_progress: float


class ReflectionCreate(BaseModel):
    positive: str
    challenge: str
    mood: str = "peaceful"
    tomorrow: str


class ReflectionResponse(BaseModel):
    id: int
    date: str
    positive: str
    challenge: str
    mood: str
    tomorrow: str

    model_config = {"from_attributes": True}


class HistoryEntry(BaseModel):
    text: str
    completed: bool


class AdminLoginRequest(BaseModel):
    password: str


class AdminUserSummary(BaseModel):
    username: str
    email: str
    name: Optional[str] = None
    registered_date: str


class AdminDataUpdate(BaseModel):
    data: dict
