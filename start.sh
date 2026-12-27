#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"

run_timed() {
  local label="$1"
  shift
  echo "[start] $label"
  /usr/bin/time -p "$@"
}

mkdir -p "/home/runner/work/_temp/omgithub-web"
DIST_DIR="$PROJECT_DIR/dist"
run_timed "create static build" mkdir -p "$DIST_DIR"
run_timed "copy public assets" cp -R "$PROJECT_DIR/public/." "$DIST_DIR/"
run_timed "verify index" test -f "$DIST_DIR/index.html"

python3 - <<PY
import json
metadata = {"project": "$PROJECT_DIR", "directory": "$DIST_DIR"}
with open("/home/runner/work/_temp/omgithub-web/deployment-output.json", "w", encoding="utf-8") as f:
    json.dump(metadata, f)
PY

run_timed "serve static preview" python3 -m http.server "$PORT" --directory "$DIST_DIR" --bind 0.0.0.0
