#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-3210}"
BASE_URL="http://127.0.0.1:${PORT}"

export PORT
export JWT_ACCESS_SECRET="${JWT_ACCESS_SECRET:-dev-access-secret}"
export JWT_REFRESH_SECRET="${JWT_REFRESH_SECRET:-dev-refresh-secret}"
export DATABASE_URL="${DATABASE_URL:-postgresql://user:pass@127.0.0.1:5432/kamba}"

node dist/server.js >/tmp/kamba_smoke_server.log 2>&1 &
SERVER_PID=$!
trap 'kill ${SERVER_PID} 2>/dev/null || true' EXIT
sleep 2

health_code=$(curl -s -o /tmp/kamba_health.json -w '%{http_code}' "${BASE_URL}/api/health")
[ "$health_code" = "200" ] || { echo "Expected /api/health=200, got ${health_code}"; exit 1; }

db_code=$(curl -s -o /tmp/kamba_db_health.json -w '%{http_code}' "${BASE_URL}/api/health/db")
if [ "$db_code" != "200" ] && [ "$db_code" != "503" ]; then
  echo "Expected /api/health/db to be 200 or 503, got ${db_code}"
  exit 1
fi

register_code=$(curl -s -o /tmp/kamba_register_invalid.json -w '%{http_code}' \
  -H 'content-type: application/json' \
  -d '{}' \
  "${BASE_URL}/api/auth/register-email")
[ "$register_code" = "400" ] || { echo "Expected invalid register body=400, got ${register_code}"; exit 1; }

missing_code=$(curl -s -o /tmp/kamba_missing.json -w '%{http_code}' "${BASE_URL}/api/does-not-exist")
[ "$missing_code" = "404" ] || { echo "Expected missing route=404, got ${missing_code}"; exit 1; }

echo "Smoke checks passed"
