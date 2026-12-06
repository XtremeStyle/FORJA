#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
docker compose stop api database
echo "FORJA stopped. PostgreSQL volume was preserved; use docker compose down only when you intentionally want to remove containers/network."
