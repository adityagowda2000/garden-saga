#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

# shellcheck source=scripts/env.sh
source "$ROOT/scripts/env.sh"

echo "=== Garden Saga — Install ==="
echo "Project: $ROOT"
echo "Node version: $NODE_VERSION"
echo ""

# --- Python ---
if ! command -v python3 >/dev/null 2>&1; then
  echo "Error: python3 is required. Install Python 3.9+ and re-run ./install.sh"
  exit 1
fi

PYTHON_VERSION="$(python3 -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")')"
echo "Python: $PYTHON_VERSION"

if [ ! -d "$VENV_DIR" ]; then
  echo "Creating Python virtual environment at .venv ..."
  python3 -m venv "$VENV_DIR"
fi

echo "Installing Python dependencies..."
"$VENV_PIP" install --upgrade pip
"$VENV_PIP" install -r requirements.txt
echo "Python dependencies installed."
echo ""

# --- Node.js (project-local binary) ---
NODE_OS="$(_node_os)"
NODE_ARCH="$(_node_arch)"
NODE_DIST="node-v${NODE_VERSION}-${NODE_OS}-${NODE_ARCH}"
NODE_URL="https://nodejs.org/dist/v${NODE_VERSION}/${NODE_DIST}.tar.xz"
TMP_ARCHIVE="$(mktemp "/tmp/${NODE_DIST}.XXXXXX.tar.xz")"

if [ ! -x "$NODE_DIR/bin/node" ]; then
  echo "Downloading Node.js $NODE_VERSION ($NODE_OS-$NODE_ARCH) ..."
  curl -fsSL "$NODE_URL" -o "$TMP_ARCHIVE"
  mkdir -p "$ROOT/.tools"
  tar -xJf "$TMP_ARCHIVE" -C "$ROOT/.tools"
  rm -f "$TMP_ARCHIVE"
  mv "$ROOT/.tools/$NODE_DIST" "$NODE_DIR"
else
  echo "Node.js $NODE_VERSION already installed at .tools/node-v${NODE_VERSION}"
fi

activate_node
echo "Node: $(node -v)"
echo "npm:  $(npm -v)"
echo ""

# --- Frontend npm packages ---
echo "Installing frontend dependencies..."
(
  cd "$ROOT/frontend"
  npm install
)
echo "Frontend dependencies installed."
echo ""

echo "=== Install complete ==="
echo "Run ./start.sh to launch the app."
