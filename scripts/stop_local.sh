#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
PID_FILE="$ROOT/.local/forja-review.pid"

# Only stop the exact Angular dev-server process recorded for this checkout.
# Verify its working directory and command before signalling it; a stale or
# unrelated PID must never be used to terminate another process.
if [[ -f "$PID_FILE" ]]; then
  read -r SERVER_PID < "$PID_FILE" || true
  if [[ "${SERVER_PID:-}" =~ ^[0-9]+$ ]] && [[ -r "/proc/$SERVER_PID/cmdline" ]]; then
    SERVER_CWD="$(readlink -f "/proc/$SERVER_PID/cwd" 2>/dev/null || true)"
    SERVER_CMD="$(tr '\0' ' ' < "/proc/$SERVER_PID/cmdline" 2>/dev/null || true)"
    if [[ "$SERVER_CWD" == "$ROOT/frontend" && "$SERVER_CMD" == ng\ serve\ --proxy-config\ proxy.conf.json\ --host\ * ]]; then
      kill -TERM "$SERVER_PID"
      for _ in {1..50}; do
        [[ -e "/proc/$SERVER_PID" ]] || break
        sleep 0.1
      done
      if [[ -e "/proc/$SERVER_PID" ]]; then
        echo "Angular did not stop within five seconds (PID $SERVER_PID); leaving it untouched." >&2
        exit 1
      fi
      echo "Stopped the verified FORJA Angular review server (PID $SERVER_PID)."
    else
      echo "Refusing to signal PID $SERVER_PID: it is not the recorded Angular process for this checkout." >&2
      exit 1
    fi
  fi
  rm -f "$PID_FILE"
fi

docker compose stop api database
echo "FORJA stopped. PostgreSQL volume was preserved; use docker compose down only when you intentionally want to remove containers/network."
