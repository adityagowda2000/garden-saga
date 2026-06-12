#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

# shellcheck source=scripts/env.sh
source "$ROOT/scripts/env.sh"

if [ ! -x "$VENV_UVICORN" ] || [ ! -d "$ROOT/frontend/node_modules" ]; then
  echo "Dependencies are not installed. Run ./install.sh first."
  exit 1
fi

activate_python
activate_node

cleanup() {
  echo ""
  echo "Shutting down Garden Saga..."
  kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "Starting backend on http://localhost:8000"
echo "  Python: $("$VENV_PYTHON" --version)"
echo "  Node:   $(node -v)"
echo ""

PYTHONPATH="$ROOT" "$VENV_UVICORN" backend.main:app --reload --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

echo "Starting frontend on http://localhost:3000"
(
  cd "$ROOT/frontend"
  npm start
) &
FRONTEND_PID=$!

echo ""
echo "Garden Saga is running!"
echo "  Frontend: http://localhost:3000"
echo "  API docs: http://localhost:8000/docs"
echo "Press Ctrl+C to stop."
wait
