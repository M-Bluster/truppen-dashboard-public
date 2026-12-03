-- The player API still uses this legacy field. Older deployments may already
-- have it because their build synchronized the schema with prisma db push.
ALTER TABLE "Player" ADD COLUMN IF NOT EXISTS "troops" JSONB DEFAULT '{}';
