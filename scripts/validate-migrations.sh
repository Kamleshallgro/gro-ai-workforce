#!/usr/bin/env bash
# Validates supabase/migrations against a throwaway local PostgreSQL cluster
# using a stub of the Supabase auth schema, then runs RLS behaviour tests.
# Requires PostgreSQL server binaries (initdb, pg_ctl) on the machine.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
if [[ -z "${PGBIN}" || ! -x "${PGBIN}/initdb" ]]; then
  echo "PostgreSQL server binaries not found; set PGBIN. Skipping." >&2
  exit 2
fi
WORK="$(mktemp -d)"
PORT="${PGPORT_TEST:-54329}"
RUN_AS=()
if [[ "$(id -u)" == "0" ]]; then
  chown -R postgres "${WORK}"
  RUN_AS=(sudo -u postgres)
  command -v sudo >/dev/null || RUN_AS=(su postgres -s /bin/bash -c)
fi
run() { if [[ ${#RUN_AS[@]} -gt 0 && "${RUN_AS[0]}" == "su" ]]; then su postgres -s /bin/bash -c "$*"; elif [[ ${#RUN_AS[@]} -gt 0 ]]; then sudo -u postgres "$@"; else "$@"; fi; }
cleanup() { run "${PGBIN}/pg_ctl" -D "${WORK}/data" -m fast stop >/dev/null 2>&1 || true; rm -rf "${WORK}"; }
trap cleanup EXIT

run "${PGBIN}/initdb" -D "${WORK}/data" -U postgres --auth=trust >/dev/null
run "${PGBIN}/pg_ctl" -D "${WORK}/data" -o "-p ${PORT} -k ${WORK} -c listen_addresses=''" -l "${WORK}/pg.log" -w start >/dev/null
PSQL=(psql -h "${WORK}" -p "${PORT}" -U postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -d postgres -c "create database gro_test" >/dev/null
"${PSQL[@]}" -d gro_test -f "${ROOT}/supabase/tests/supabase_auth_stub.sql" >/dev/null
for f in "${ROOT}"/supabase/migrations/*.sql; do
  echo "applying $(basename "$f")"
  "${PSQL[@]}" -d gro_test -f "$f" >/dev/null
done
"${PSQL[@]}" -d gro_test -f "${ROOT}/supabase/tests/rls_test.sql"
echo "MIGRATIONS VALID"
