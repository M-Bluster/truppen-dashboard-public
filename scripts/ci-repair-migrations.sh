#!/usr/bin/env bash
set -euo pipefail

# Prefer direct (non-pooler) DB URL for schema changes if provided.
export DATABASE_URL="${DATABASE_URL_DIRECT:-${DATABASE_URL}}"

echo "▶ prisma generate"
npx prisma generate

# 1) Mark earlier problem migrations as rolled back (harmless if absent).
for MIG in 20250906020901_add_villages_operations; do
  echo "↺ resolve --rolled-back $MIG (ignore errors)"
  npx prisma migrate resolve --rolled-back "$MIG" || true
done

# 2) **Baseline** the troublesome init migration as APPLIED so Prisma won't try to re-create existing tables/enums.
echo "↺ baseline init as applied (ignore if already applied)"
npx prisma migrate resolve --applied 20250906021000_init || true

# 3) Reconcile the actual DB schema to the Prisma schema.
#    If your DB might need destructive changes, set PRISMA_DB_PUSH_EXTRA='--accept-data-loss' in Netlify env.
echo "▶ prisma db push (create any missing tables/types/indexes)"
npx prisma db push ${PRISMA_DB_PUSH_EXTRA:-}

# 4) Now run deploy for any *future* migrations you add later.
echo "▶ prisma migrate deploy"
npx prisma migrate deploy