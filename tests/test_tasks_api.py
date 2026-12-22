
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
import pytest

from backend.auth_utils import get_current_user
from backend.database import Base, get_db
from backend.models import User
from backend.routers.tasks import router


@pytest.fixture
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    TestingSession = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=engine,
    )

    Base.metadata.create_all(bind=engine)
    db = TestingSession()

    user = User(
        username="testuser",
        email="test@example.com",
        password_hash="test-hash",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    app = FastAPI()
    app.include_router(router)

    def override_get_db():
        yield db

    def override_get_current_user():
        return db.get(User, user.id)

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = (
        override_get_current_user
    )

    with TestClient(app) as test_client:
        yield test_client

    db.close()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def test_create_task_through_api(client):
    response = client.post(
        "/tasks",
        json={
            "text": "Water the plants",
            "category": "daily",
        },
    )

    assert response.status_code == 200
    assert response.json()["text"] == "Water the plants"
    assert response.json()["completed"] is False


def test_completing_task_updates_plant_progress(client):
    client.post("/tasks/set-count", json={"count": 5})

    tasks = client.get("/tasks").json()
    task_id = tasks[0]["id"]

    response = client.put(
        f"/tasks/{task_id}",
        json={"completed": True},
    )

    assert response.status_code == 200

    state = client.get("/game/state").json()

    assert state["plant_progress"] == 0.2
    assert state["plant_growth_stage"] == 1


def test_deleting_completed_task_recalculates_progress(client):
    client.post("/tasks/set-count", json={"count": 5})

    tasks = client.get("/tasks").json()

    for task in tasks[:2]:
        client.put(
            f"/tasks/{task['id']}",
            json={"completed": True},
        )

    response = client.delete(
        f"/tasks/{tasks[0]['id']}"
    )

    assert response.status_code == 200

    state = client.get("/game/state").json()

    assert state["plant_progress"] == 0.25
    assert state["plant_growth_stage"] == 1
