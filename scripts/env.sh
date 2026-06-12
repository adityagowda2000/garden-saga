# Shared environment for install.sh and start.sh
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NODE_VERSION="$(tr -d '[:space:]' < "$ROOT/.nvmrc")"
NODE_DIR="$ROOT/.tools/node-v${NODE_VERSION}"
VENV_DIR="$ROOT/.venv"
VENV_PYTHON="$VENV_DIR/bin/python"
VENV_PIP="$VENV_DIR/bin/pip"
VENV_UVICORN="$VENV_DIR/bin/uvicorn"

_node_arch() {
  case "$(uname -m)" in
    arm64|aarch64) echo "arm64" ;;
    x86_64) echo "x64" ;;
    *)
      echo "Unsupported CPU architecture: $(uname -m)" >&2
      exit 1
      ;;
  esac
}

_node_os() {
  case "$(uname -s)" in
    Darwin) echo "darwin" ;;
    Linux) echo "linux" ;;
    *)
      echo "Unsupported OS: $(uname -s)" >&2
      exit 1
      ;;
  esac
}

activate_python() {
  if [ ! -x "$VENV_PYTHON" ]; then
    echo "Python venv not found. Run ./install.sh first."
    exit 1
  fi
}

activate_node() {
  if [ ! -x "$NODE_DIR/bin/node" ]; then
    echo "Node.js $NODE_VERSION not found. Run ./install.sh first."
    exit 1
  fi
  export PATH="$NODE_DIR/bin:$PATH"
}
