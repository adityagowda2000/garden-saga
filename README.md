# 🌸 Garden Saga

A habit-building web app where users grow a virtual garden by completing daily tasks, tracking streaks, and reflecting on their progress.

## Project Structure

```
GARDEN SAGA/
├── install.sh / install.ps1 / install.bat   # Install dependencies
├── start.sh / start.ps1 / start.bat         # Start frontend + backend
├── .nvmrc                # Pinned Node version (20.18.1)
├── scripts/env.sh        # Shared venv + Node activation
├── requirements.txt      # Python backend dependencies
├── backend/              # FastAPI + SQLite API
│   ├── main.py
│   ├── models.py
│   ├── database.py
│   └── routers/
└── frontend/             # Vanilla JS static site
    ├── package.json
    ├── css/styles.css
    ├── js/               # API client + game logic
    └── *.html            # App pages
```

## Quick Start

**macOS / Linux**

```bash
./install.sh   # once: Python venv, Node 20.18.1, npm packages
./start.sh     # launch frontend + backend
```

**Windows**

```powershell
# In PowerShell (or double-click the .bat files)
.\install.ps1   # once
.\start.ps1     # launch frontend + backend
```

Or double-click `install.bat`, then `start.bat`.

Requires [Python 3.9+](https://www.python.org/downloads/) (check "Add Python to PATH" during install).

- **Frontend:** http://localhost:3000
- **API:** http://localhost:8000
- **API docs:** http://localhost:8000/docs

### Manual setup

```bash
./install.sh

# Or step by step:
source scripts/env.sh
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
# Node 20.18.1 is installed to .tools/nvm by install.sh
cd frontend && npm install

./start.sh
```

## Features

- User registration & login (JWT auth)
- Profile setup (interests, goals, garden type)
- Daily task management with plant growth visualization
- Streak tracking & milestone rewards
- End-of-day reflection journal
- Activity calendar & history
- Admin panel for user data (`admin.html`, password: `gardenAdmin123`)

## Tech Stack

| Layer    | Stack                          |
|----------|--------------------------------|
| Frontend | HTML, CSS, Vanilla JavaScript  |
| Backend  | FastAPI, SQLAlchemy            |
| Database | SQLite (`garden_saga.db`)      |

See **[docs/DATABASE.md](docs/DATABASE.md)** for ER diagram, table definitions, and how to inspect the database for DBMS project reports.

## Pages

| Page | Description |
|------|-------------|
| `index.html` | Login & sign up |
| `instruction.html` | Onboarding walkthrough |
| `userinfo.html` | Profile setup |
| `home.html` | Dashboard |
| `dailygoals.html` | Tasks & plant growth |
| `rewards.html` | Streaks, milestones, stats |
| `reflection.html` | End-of-day journal |
| `admin.html` | Admin user data view |

## License

Educational and personal use.
