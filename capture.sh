#!/usr/bin/env bash
set -euo pipefail

run_timed() {
  local label="$1"
  shift
  echo "[capture] $label"
  /usr/bin/time -p "$@"
}

: "${CAPTURE_URL:?Set CAPTURE_URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR}"
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
mkdir -p "$CAPTURE_DIR"

run_timed "open browser and capture views" node "${RUNTIME_DIR:?}/scripts/default-capture.mjs"
