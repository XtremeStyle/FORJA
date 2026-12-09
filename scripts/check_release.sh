#!/usr/bin/env bash
# Exercise the release image with a new PostgreSQL database and loopback TLS.
set -euo pipefail
cd "$(dirname "$0")/.."

qa_id="forja-qa-$(openssl rand -hex 6)"
database="$qa_id-pg"
application="$qa_id-web"
scratch=$(mktemp -d)
cleanup() {
  result=$?
  if (( result != 0 )); then docker logs --tail 100 "$application" 2>/dev/null || true; fi
  docker rm -fv "$application" "$database" >/dev/null 2>&1 || true
  docker network rm "$qa_id" >/dev/null 2>&1 || true
  rm -rf "$scratch"
}
trap cleanup EXIT

image=${1:-forja-full:qa}
if (( $# == 0 )); then docker build -t "$image" .; fi
port=${FORJA_RELEASE_PORT:-18443}
origin="https://127.0.0.1:$port"
password=$(openssl rand -hex 24)
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=localhost -addext 'subjectAltName=IP:127.0.0.1' \
  -keyout "$scratch/server.key" -out "$scratch/server.crt" 2>/dev/null
# The temporary directory is private on the host. The non-root container needs to read the mounted key.
chmod 644 "$scratch/server.key"
docker network create "$qa_id" >/dev/null
docker run -d --name "$database" --network "$qa_id" --network-alias postgres \
  -e POSTGRES_DB=forja -e POSTGRES_USER=forja -e POSTGRES_PASSWORD="$password" postgres:17-alpine >/dev/null

for (( attempt=0; attempt<60; attempt++ )); do
  if docker exec "$database" pg_isready -h 127.0.0.1 -U forja -d forja >/dev/null 2>&1; then break; fi
  sleep 1
done
docker exec "$database" pg_isready -h 127.0.0.1 -U forja -d forja >/dev/null

docker run -d --name "$application" --network "$qa_id" -p "127.0.0.1:$port:8080" \
  --memory=512m --memory-swap=512m --cpus="${FORJA_RELEASE_CPUS:-1}" \
  -v "$scratch/server.key:/qa/server.key:ro" -v "$scratch/server.crt:/qa/server.crt:ro" \
  -e JAVA_TOOL_OPTIONS -e SPRING_PROFILES_ACTIVE=production -e FORJA_PUBLIC_ORIGIN="$origin" \
  -e FORJA_JDBC_URL=jdbc:postgresql://postgres:5432/forja -e FORJA_DB_USER=forja -e FORJA_DB_PASSWORD="$password" \
  -e SERVER_SSL_ENABLED=true -e SERVER_SSL_CERTIFICATE=file:/qa/server.crt \
  -e SERVER_SSL_CERTIFICATE_PRIVATE_KEY=file:/qa/server.key "$image" >/dev/null
for (( attempt=0; attempt<240; attempt++ )); do
  if curl -fs --max-time 6 --cacert "$scratch/server.crt" "$origin/api/ready" > /dev/null; then break; fi
  if [[ $(docker inspect -f '{{.State.Running}}' "$application") != true ]]; then exit 1; fi
  sleep 1
done
curl --fail --silent --show-error --max-time 6 --cacert "$scratch/server.crt" "$origin/api/ready"
printf '\n'
docker exec "$database" psql -U forja -d forja -c 'SELECT version, success FROM flyway_schema_history ORDER BY installed_rank'

python3 tests/stack_contract.py --base "$origin" --origin "$origin" --ca-cert "$scratch/server.crt" --disposable

export FORJA_BROWSER_URL="$origin" FORJA_TEST_TLS=1
if [[ -n ${FORJA_BROWSER_EVIDENCE_DIR:-} ]]; then
  export FORJA_BROWSER_EVIDENCE_DIR
else
  export FORJA_BROWSER_EVIDENCE_DIR="$scratch/evidence"
fi

(
  cd frontend
  node tests/engine/release-browser.mjs
  node tests/engine/campaign-browser.mjs
  node tests/engine/academy-browser.mjs
  node tests/engine/duel-browser.mjs
  node tests/engine/scene-browser.mjs
  node tests/engine/audio-browser.mjs
  node tests/engine/browser-check.mjs
  node scripts/strict-tests.mjs tests/engine/render-adapter-browser.test.mjs
  npm run test:workshop-lifecycle
  npm run test:physics
)
docker stats --no-stream --format 'Release runtime: {{.MemUsage}} · CPU {{.CPUPerc}}' "$application"
