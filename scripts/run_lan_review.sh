#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if ! command -v docker >/dev/null || ! docker compose version >/dev/null; then
  echo "Docker Compose is required for PostgreSQL and Spring Boot." >&2
  exit 1
fi
if ! command -v mise >/dev/null; then
  echo "Install mise to activate the project-pinned Node.js and Maven versions." >&2
  exit 1
fi
if [[ ! -f .env || ! -d frontend/node_modules ]]; then
  echo "Prepare .env from .env.example and run npm ci in frontend/." >&2
  exit 1
fi

LAN_IP="${FORJA_LAN_IP:-$(ip -4 route get 1.1.1.1 | sed -n 's/.* src \([^ ]*\).*/\1/p' | head -1)}"
python3 - "$LAN_IP" <<'PY'
import ipaddress
import sys

try:
    address = ipaddress.ip_address(sys.argv[1])
except ValueError:
    raise SystemExit('No se encontró una IPv4 local válida; define FORJA_LAN_IP con la dirección de tu red privada.')
private = tuple(map(ipaddress.ip_network, ('10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16')))
if address.version != 4 or not any(address in network for network in private):
    raise SystemExit('La vista LAN solo se enlaza a una IPv4 privada RFC1918.')
PY

export FORJA_PUBLIC_ORIGIN="http://localhost:4200,http://${LAN_IP}:4200"
docker compose up --build -d database api
echo "FORJA Angular (LAN privada): http://${LAN_IP}:4200"
echo "Spring API sigue enlazada solo a 127.0.0.1:8080; PostgreSQL no publica un puerto del host."
echo "Ctrl+C detiene Angular. Después usa scripts/stop_local.sh para parar API y PostgreSQL."
cd frontend
exec mise exec -- npm start -- --host "$LAN_IP"
