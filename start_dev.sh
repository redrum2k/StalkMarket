#!/bin/bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"
VENV_DIR="${STALK_VENV:-$ROOT_DIR/.venv-local}"
if [ ! -x "$VENV_DIR/bin/python" ]; then
  python3 -m venv "$VENV_DIR"
  "$VENV_DIR/bin/python" -m pip install -r requirements.txt
fi
echo "Stalk Market → http://localhost:${PORT:-8000}"
exec "$VENV_DIR/bin/python" -m uvicorn main.Code.server:api --host 127.0.0.1 --port "${PORT:-8000}"
