#!/bin/sh
set -eu

cd /app

echo "[api] waiting for database and applying migrations..."
npx prisma migrate deploy

if [ "${SEED_ON_START:-0}" = "1" ]; then
  echo "[api] SEED_ON_START=1 — running demo seed..."
  node apps/api/prisma/seed.mjs
fi

echo "[api] starting NestJS on 0.0.0.0:${PORT:-3000}"
exec node apps/api/dist/main.js
