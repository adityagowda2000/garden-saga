from __future__ import annotations

from sqlalchemy import inspect, text

from backend.database import engine


def run_migrations() -> None:
    """Apply lightweight SQLite migrations for existing databases."""
    inspector = inspect(engine)
    if "user_profiles" not in inspector.get_table_names():
        return

    columns = {col["name"] for col in inspector.get_columns("user_profiles")}
    if "birthdate" not in columns:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE user_profiles ADD COLUMN birthdate VARCHAR(10) DEFAULT ''"))
