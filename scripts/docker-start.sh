#!/bin/sh
set -eu

if [ "${#JWT_TOKEN_SECRET}" -lt 32 ]; then
  echo 'JWT_TOKEN_SECRET must contain at least 32 characters.' >&2
  exit 1
fi

node node_modules/typeorm/cli.js migration:run -d dist/db/data-source.js
node dist/scripts/seed.js
exec node dist/src/main.js
