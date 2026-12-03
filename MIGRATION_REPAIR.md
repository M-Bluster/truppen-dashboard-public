# Migration Repair Guide

This guide helps resolve Prisma migration issues on Netlify, specifically the P3009 error where migrations get stuck.

## Quick Fix

The build process now includes automatic migration repair:

```bash
npm run build:netlify
```

This script will:
1. Generate Prisma client
2. Proactively roll back known failed migrations (Prisma-only, no psql dependency)
3. Deploy migrations cleanly (with idempotent enum creation)
4. Run data migration
5. Build the application

### Key Improvements
- ✅ **No psql dependency**: Uses Prisma CLI only for repair operations
- ✅ **Permission-safe**: Uses `bash scripts/...` to avoid exec bit issues
- ✅ **Proactive repair**: Targets known failed migration IDs (including init migration)
- ✅ **Configurable**: Can set `PRISMA_REPAIR_MIGRATIONS` env var for additional IDs
- ✅ **Idempotent enums**: Migration handles existing enum types gracefully (fixes P3018)
- ✅ **Direct DB connection**: Supports `DATABASE_URL_DIRECT` for non-pooler connections
- ✅ **Comprehensive coverage**: Handles both old and new migration failures

## Manual Repair Steps

If the automatic repair doesn't work, follow these steps:

### 1. Check Migration Status

```bash
npm run check-migrations
```

This will show:
- Recent migration history
- Which tables exist
- Current data status

### 2. Manual Migration Repair

```bash
# Mark specific failed migrations as rolled back (Prisma-only approach)
npx prisma migrate resolve --rolled-back 20250906020901_add_villages_operations

# Deploy migrations
npx prisma migrate deploy
```

### 3. Configure Additional Migration IDs

If you encounter other stuck migrations, you can configure them via environment variable:

```bash
# In Netlify environment variables
PRISMA_REPAIR_MIGRATIONS="20250906020901_add_villages_operations,2025..._some_other_migration"
```

Or add them directly to the script's `DEFAULT_ID` variable.

### 4. Clean Partial Objects (if needed)

If migrations partially created objects, clean them:

```sql
-- Check what tables exist
SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename IN 
  ('Village','Target','Operation','OperationAssignment','OperationRow');

-- Drop partial objects if needed (be careful!)
DROP TABLE IF EXISTS "OperationRow" CASCADE;
DROP TABLE IF EXISTS "OperationAssignment" CASCADE;
DROP TABLE IF EXISTS "Operation" CASCADE;
DROP TABLE IF EXISTS "Target" CASCADE;
DROP TABLE IF EXISTS "Village" CASCADE;
DROP TYPE IF EXISTS "OperationType" CASCADE;
```

### 5. Re-run Build

After cleaning, the build should succeed:

```bash
npm run build:netlify
```

## Database Connection Notes

- Use the **direct connection URL** (not pooler) for migrations
- Neon pooler can be quirky with advisory locks during migrations
- The build script handles connection issues gracefully

## Troubleshooting

### Common Issues

1. **P3009 Error**: Migration stuck in "in progress" state
   - Solution: Use the repair script to mark as rolled back

2. **Partial Table Creation**: Migration failed partway through
   - Solution: Clean partial objects and re-run

3. **Connection Issues**: Database connection fails during build
   - Solution: Check DATABASE_URL and use direct connection

### Debug Commands

```bash
# Check migration status
npm run check-migrations

# Check enum status
npm run check-enums

# Test database connection
npx prisma db pull

# Generate client only
npx prisma generate

# Deploy migrations only
npx prisma migrate deploy
```

### Enum Debugging

If you encounter P3018 "type already exists" errors:

```bash
# Check what enums exist in the database
npm run check-enums

# Manual enum inspection (if needed)
psql $DATABASE_URL -c "
SELECT t.typname, e.enumlabel
FROM pg_type t
JOIN pg_enum e ON e.enumtypid = t.oid
JOIN pg_namespace n ON n.oid = t.typnamespace
WHERE n.nspname = current_schema()
ORDER BY t.typname, e.enumsortorder;
"
```

## Environment Variables

### Optional Configuration

- **`PRISMA_REPAIR_MIGRATIONS`**: Comma-separated list of migration IDs to repair
  - Default: `"20250906020901_add_villages_operations,20250906021000_init"`
  - Example: `"20250906020901_add_villages_operations,20250906021000_init,20250906022000_another"`

- **`DATABASE_URL_DIRECT`**: Direct database connection (non-pooler) for schema changes
  - Use this if you experience connection pool issues during migrations
  - Falls back to `DATABASE_URL` if not set
  - Example: `postgresql://user:pass@host:5432/db` (without `?pgbouncer=true`)

### Netlify Configuration

Add these to your Netlify environment variables if needed:

```bash
# Optional: Override default migration IDs to repair
PRISMA_REPAIR_MIGRATIONS=20250906020901_add_villages_operations,20250906021000_init

# Optional: Use direct connection for migrations (if pooler issues)
DATABASE_URL_DIRECT=postgresql://user:pass@host:5432/db
```

## Prevention

The build process is now hardened with:
- ✅ Automatic failed migration detection
- ✅ Proactive migration repair (including init migration)
- ✅ Idempotent enum creation (fixes P3018)
- ✅ Idempotent data migration
- ✅ Direct database connection support
- ✅ Comprehensive error handling
- ✅ Connection retry logic
- ✅ Detailed logging

This should prevent future migration issues on Netlify.
