# Garden Saga — Database Design

## DBMS

| Item | Value |
|------|-------|
| **DBMS** | SQLite 3 |
| **ORM** | SQLAlchemy |
| **Database file** | `garden_saga.db` (project root, created on first backend start) |
| **Connection string** | `sqlite:///./garden_saga.db` |

SQLite is a lightweight, file-based relational DBMS. Garden Saga uses it for local development and demos; all tables are created automatically via SQLAlchemy models in `backend/models.py`.

---

## Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o| user_profiles : has
    users ||--o| game_states : has
    users ||--o| admin_data : has
    users ||--o{ tasks : owns
    users ||--o{ reflections : writes
    users ||--o{ task_history : archives

    users {
        int id PK
        string username UK
        string email UK
        string phone
        string password_hash
        datetime created_at
    }

    user_profiles {
        int id PK
        int user_id FK UK
        string name
        string birthdate
        int age
        text interests
        string goal_time
        text goals
        string garden_type
    }

    game_states {
        int id PK
        int user_id FK UK
        int streak
        int longest_streak
        int total_tasks_completed
        int total_plants_grown
        int garden_level
        string last_login_date
        int plant_growth_stage
        float plant_progress
    }

    tasks {
        int id PK
        int user_id FK
        string text
        boolean completed
        string category
        int sort_order
        date task_date
    }

    reflections {
        int id PK
        int user_id FK
        string reflection_date
        text positive
        text challenge
        string mood
        text tomorrow
        datetime created_at
    }

    task_history {
        int id PK
        int user_id FK
        string history_date
        text tasks_json
    }

    admin_data {
        int id PK
        int user_id FK UK
        text data_json
    }

    password_resets {
        int id PK
        string contact
        string code
        datetime created_at
    }
```

**Legend:** PK = Primary Key, FK = Foreign Key, UK = Unique

`password_resets` is standalone (no FK to `users`) — used for forgot-password flow by email/phone contact.

---

## Tables

### 1. `users`

Core authentication and account table.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PK, AUTO | User ID |
| `username` | VARCHAR(64) | UNIQUE, NOT NULL, INDEX | Login username |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL, INDEX | Email address |
| `phone` | VARCHAR(32) | NULL | Optional phone |
| `password_hash` | VARCHAR(255) | NOT NULL | Bcrypt password hash |
| `created_at` | DATETIME | DEFAULT now | Registration timestamp |

---

### 2. `user_profiles`

One-to-one profile data per user (onboarding / settings).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PK | Profile row ID |
| `user_id` | INTEGER | FK → `users.id`, UNIQUE | Owner |
| `name` | VARCHAR(120) | DEFAULT '' | Display name |
| `birthdate` | VARCHAR(10) | DEFAULT '' | ISO date (YYYY-MM-DD) |
| `age` | INTEGER | DEFAULT 0 | Computed from birthdate |
| `interests` | TEXT | DEFAULT '[]' | JSON array of interest tags |
| `goal_time` | VARCHAR(64) | DEFAULT '' | Daily time goal |
| `goals` | TEXT | DEFAULT '' | Free-text goals |
| `garden_type` | VARCHAR(32) | DEFAULT 'flower' | Garden theme (always flower) |

---

### 3. `game_states`

One-to-one gamification state per user (streaks, plant growth).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PK | State row ID |
| `user_id` | INTEGER | FK → `users.id`, UNIQUE | Owner |
| `streak` | INTEGER | DEFAULT 0 | Current daily streak |
| `longest_streak` | INTEGER | DEFAULT 0 | Best streak ever |
| `total_tasks_completed` | INTEGER | DEFAULT 0 | Lifetime completed tasks |
| `total_plants_grown` | INTEGER | DEFAULT 1 | Plants grown count |
| `garden_level` | INTEGER | DEFAULT 1 | Garden level |
| `last_login_date` | VARCHAR(32) | DEFAULT '' | Last activity date |
| `plant_growth_stage` | INTEGER | DEFAULT 0 | 0=seed, 1=sprout, 2=bloom |
| `plant_progress` | FLOAT | DEFAULT 0.0 | Growth progress 0.0–1.0 |

---

### 4. `tasks`

Daily tasks (many per user, one row per task per day).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PK | Task ID |
| `user_id` | INTEGER | FK → `users.id`, INDEX | Owner |
| `text` | VARCHAR(500) | NOT NULL | Task description |
| `completed` | BOOLEAN | DEFAULT FALSE | Completion flag |
| `category` | VARCHAR(64) | DEFAULT 'daily' | Task category |
| `sort_order` | INTEGER | DEFAULT 0 | Display order |
| `task_date` | DATE | INDEX | Calendar date for this task |

---

### 5. `reflections`

End-of-day journal entries.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PK | Reflection ID |
| `user_id` | INTEGER | FK → `users.id`, INDEX | Owner |
| `reflection_date` | VARCHAR(32) | NOT NULL | Date key |
| `positive` | TEXT | NOT NULL | What went well |
| `challenge` | TEXT | NOT NULL | Challenges faced |
| `mood` | VARCHAR(32) | DEFAULT 'peaceful' | Mood label |
| `tomorrow` | TEXT | NOT NULL | Plan for tomorrow |
| `created_at` | DATETIME | DEFAULT now | Created timestamp |

---

### 6. `task_history`

Archived snapshot of tasks per day (JSON blob).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PK | History row ID |
| `user_id` | INTEGER | FK → `users.id`, INDEX | Owner |
| `history_date` | VARCHAR(32) | INDEX | Date key |
| `tasks_json` | TEXT | DEFAULT '[]' | JSON array of task objects |

---

### 7. `admin_data`

One-to-one admin export mirror per user.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PK | Row ID |
| `user_id` | INTEGER | FK → `users.id`, UNIQUE | Owner |
| `data_json` | TEXT | DEFAULT '{}' | Full profile JSON for admin panel |

---

### 8. `password_resets`

Password reset tokens (not linked to `users` by FK).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PK | Row ID |
| `contact` | VARCHAR(255) | INDEX | Email or phone |
| `code` | VARCHAR(8) | NOT NULL | Reset code |
| `created_at` | DATETIME | DEFAULT now | Issue time |

---

## Relationships Summary

| Relationship | Type | On delete |
|--------------|------|-----------|
| `users` → `user_profiles` | 1 : 1 | FK on profile |
| `users` → `game_states` | 1 : 1 | FK on game_state |
| `users` → `admin_data` | 1 : 1 | FK on admin_data |
| `users` → `tasks` | 1 : N | FK on tasks |
| `users` → `reflections` | 1 : N | FK on reflections |
| `users` → `task_history` | 1 : N | FK on task_history |

---

## How to View Tables (for demos / viva)

### Option A — SQLite CLI

```bash
# macOS / Linux (after app has run once)
sqlite3 garden_saga.db

.tables
.schema users
SELECT * FROM users;
.quit
```

```powershell
# Windows
sqlite3 garden_saga.db
.tables
.schema users
```

### Option B — DB Browser for SQLite (GUI)

1. Download [DB Browser for SQLite](https://sqlitebrowser.org/)
2. Open `garden_saga.db`
3. **Database Structure** tab → see tables and FKs
4. **Browse Data** tab → view rows

### Option C — Export schema to SQL

```bash
sqlite3 garden_saga.db .schema > schema.sql
```

### Option D — Draw.io / Lucidchart

Import the Mermaid ER diagram above, or redraw using the table specs in this document.

---

## Normalization Notes (for DBMS report)

- **1NF:** Atomic columns; `interests` and `tasks_json` store JSON strings (denormalized for simplicity).
- **2NF / 3NF:** Profile, game state, and admin data are split into separate tables to avoid repeating user columns.
- **Referential integrity:** Child tables use `FOREIGN KEY (user_id) REFERENCES users(id)`.

---

## Source Files

| File | Role |
|------|------|
| `backend/models.py` | Table definitions (ORM) |
| `backend/database.py` | Engine and session |
| `backend/migrations.py` | Lightweight schema patches |
| `backend/config.py` | `database_url` setting |
