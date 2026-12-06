#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if ! command -v docker >/dev/null || ! docker compose version >/dev/null; then
  echo "Docker Compose is required for PostgreSQL and Spring Boot." >&2
  exit 1
fi
if ! command -v mise >/dev/null; then
  echo "Install mise to activate the pinned Node.js and Maven versions in .mise.toml." >&2
  exit 1
fi
if [[ ! -f .env ]]; then
  echo "Create .env with FORJA_LOCAL_DB_PASSWORD (see .env.example)." >&2
  exit 1
fi
if [[ ! -d frontend/node_modules ]]; then
  echo "Install the pinned Node toolchain with mise and run npm ci in frontend/." >&2
  exit 1
fi

docker compose up --build -d database api
echo "FORJA API: http://127.0.0.1:8080"
echo "FORJA Angular: http://127.0.0.1:4200"
echo "Ctrl+C stops Angular; run 'docker compose stop api database' to stop the backend and database."
cd frontend
exec mise exec -- npm start -- --host 127.0.0.1
