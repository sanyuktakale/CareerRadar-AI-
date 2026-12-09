#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

for cmd in python3 node npm; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Error: Required command '$cmd' was not found in PATH." >&2
    exit 1
  fi
done

if [ ! -x "$BACKEND_DIR/.venv/bin/uvicorn" ] || ! "$BACKEND_DIR/.venv/bin/python" -c "import fastapi, uvicorn, sqlalchemy, pydantic_settings" >/dev/null 2>&1; then
  echo "Setting up backend virtual environment..."
  python3 -m venv "$BACKEND_DIR/.venv"
  "$BACKEND_DIR/.venv/bin/pip" install -r "$BACKEND_DIR/requirements.txt"
fi

if [ ! -f "$BACKEND_DIR/.env" ] && [ -f "$BACKEND_DIR/.env.example" ]; then
  cp "$BACKEND_DIR/.env.example" "$BACKEND_DIR/.env"
fi

if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
  echo "Installing frontend dependencies..."
  (cd "$FRONTEND_DIR" && npm install)
fi

if [ ! -f "$FRONTEND_DIR/.env.local" ]; then
  cat > "$FRONTEND_DIR/.env.local" <<'EOF'
# Local live full-stack development against the FastAPI backend.
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_USE_SAMPLE_DATA=false
EOF
fi

check_port_free() {
  local port="$1"
  local name="$2"
  if command -v lsof >/dev/null 2>&1 && lsof -iTCP:"$port" -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo "Error: Port $port ($name) is already in use. Stop the existing process and try again." >&2
    exit 1
  fi
}

check_port_free 8000 "FastAPI backend"
check_port_free 5173 "Vite frontend"

kill_tree() {
  local pid="$1"
  if [ -z "$pid" ]; then
    return
  fi
  if command -v pkill >/dev/null 2>&1; then
    pkill -TERM -P "$pid" 2>/dev/null || true
  fi
  kill "$pid" 2>/dev/null || true
}

cleanup() {
  local exit_code=$?
  trap - EXIT INT TERM
  echo ""
  echo "Stopping CareerRadar AI servers..."
  kill_tree "${BACKEND_PID:-}"
  kill_tree "${FRONTEND_PID:-}"
  wait 2>/dev/null || true
  exit "$exit_code"
}

trap cleanup EXIT INT TERM

echo "Starting FastAPI backend on http://127.0.0.1:8000 ..."
(cd "$BACKEND_DIR" && exec .venv/bin/uvicorn app.main:app --reload --host 127.0.0.1 --port 8000) &
BACKEND_PID=$!

echo "Starting Vite frontend on http://127.0.0.1:5173 ..."
(cd "$FRONTEND_DIR" && exec npm run dev -- --host 127.0.0.1 --port 5173 --strictPort) &
FRONTEND_PID=$!

sleep 1
if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
  echo "Error: FastAPI backend failed to start." >&2
  exit 1
fi
if ! kill -0 "$FRONTEND_PID" 2>/dev/null; then
  echo "Error: Vite frontend failed to start." >&2
  exit 1
fi

echo "CareerRadar AI is running:"
echo "  Frontend: http://127.0.0.1:5173"
echo "  Backend:  http://127.0.0.1:8000 (Swagger Docs: http://127.0.0.1:8000/docs)"
echo "Press Ctrl+C to stop both servers."

while kill -0 "$BACKEND_PID" 2>/dev/null && kill -0 "$FRONTEND_PID" 2>/dev/null; do
  sleep 1
done

echo "One of the CareerRadar AI servers exited unexpectedly." >&2
exit 1
