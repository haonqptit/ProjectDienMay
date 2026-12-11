#!/bin/sh
set -eu
umask 077
destination=${1:?Pass an independent backup directory}
mkdir -p "$destination"
destination=$(cd "$destination" && pwd)
stamp=$(date -u +%Y%m%dT%H%M%SZ)
temporary=$(mktemp -d "$destination/.backup.XXXXXX")
target="$destination/$stamp-${temporary##*.}"
trap 'test ! -d "$temporary" || rm -f "$temporary/database.dump" "$temporary/media.tgz" "$temporary/SHA256SUMS"; test ! -d "$temporary" || rmdir "$temporary"' EXIT

docker compose exec -T postgres pg_dump --no-owner --no-privileges -Fc -U huyhoang -d huyhoang > "$temporary/database.dump"
docker compose run --rm -T --no-deps --user root --entrypoint tar app -czf - -C /app/media . > "$temporary/media.tgz"
(cd "$temporary" && sha256sum database.dump media.tgz > SHA256SUMS)
mv "$temporary" "$target"
printf '%s\n' "$target"
