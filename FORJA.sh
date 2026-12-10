#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

mode=${1:-}
if (( $# > 1 )) || [[ -n "$mode" && "$mode" != --demo && "$mode" != stop ]]; then
  printf 'Uso: %s [--demo | stop]\n' "$0" >&2
  exit 2
fi

if ! command -v docker >/dev/null || ! docker compose version >/dev/null 2>&1; then
  printf 'Instala Docker con el complemento Compose y vuelve a ejecutar FORJA.\n' >&2
  exit 1
fi
if ! docker info >/dev/null 2>&1; then
  printf 'Arranca Docker y comprueba que tu usuario tenga acceso.\n' >&2
  exit 1
fi

if [[ "$mode" == stop && ! -f .env ]]; then
  printf 'FORJA aún no tiene una instalación local en esta carpeta.\n'
  exit 0
fi

if [[ ! -f .env ]]; then
  password=$(od -An -N24 -tx1 /dev/urandom | tr -d '[:space:]')
  if ! (umask 077; set -o noclobber; printf 'FORJA_LOCAL_DB_PASSWORD=%s\n' "$password" > .env) && [[ ! -f .env ]]; then
    exit 1
  fi
fi

compose=(docker compose --env-file .env)
if [[ "$mode" == stop ]]; then
  "${compose[@]}" stop portal database
  exit 0
fi
if ! command -v curl >/dev/null; then
  printf 'Instala curl para comprobar el arranque de FORJA.\n' >&2
  exit 1
fi
if [[ "$mode" == --demo ]]; then
  compose+=(--env-file docs/demo-pilots.env.example)
fi

printf 'Preparando FORJA. La primera compilación puede tardar varios minutos.\n'
"${compose[@]}" up -d --build portal
url="http://$("${compose[@]}" port portal 8080)"
printf 'Esperando la conexión con PostgreSQL.\n'
for (( attempt=0; attempt<120; attempt++ )); do
  if curl --fail --silent --max-time 3 "$url/api/ready" >/dev/null; then
    printf 'FORJA está listo en %s\n' "$url"
    exit 0
  fi
  sleep 1
done

printf 'El portal no respondió a tiempo. Últimos mensajes de arranque:\n' >&2
"${compose[@]}" logs --tail=35 portal database >&2
exit 1
