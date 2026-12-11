#!/bin/sh
set -eu
backup=${1:?Pass a verified backup directory}
[ "${2:-}" = "--into-empty-stack" ] || { printf '%s\n' 'Use --into-empty-stack with a fresh, isolated Compose project.' >&2; exit 1; }
backup=$(cd "$backup" && pwd)
(cd "$backup" && sha256sum -c SHA256SUMS)

docker compose up -d --wait postgres
tables=$(docker compose exec -T postgres psql -U huyhoang -d huyhoang -Atc "select count(*) from pg_tables where schemaname = 'public'")
[ "$tables" = "0" ] || { printf '%s\n' 'Database already contains tables.' >&2; exit 1; }
docker compose run --rm -T --no-deps --entrypoint sh app -ec 'test -z "$(ls -A /app/media)"'
docker compose exec -T postgres pg_restore --exit-on-error --single-transaction --no-owner --no-privileges -U huyhoang -d huyhoang < "$backup/database.dump"
docker compose run --rm -T --no-deps --entrypoint tar app -xzf - -C /app/media < "$backup/media.tgz"
