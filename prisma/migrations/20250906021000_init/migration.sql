-- Guarded creation of "Tribe" enum
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'Tribe'
      AND n.nspname = current_schema()
  ) THEN
    -- Create if missing (use the EXACT labels from your original CREATE TYPE)
    CREATE TYPE "Tribe" AS ENUM (
      'ROMANS', 'TEUTONS', 'GAULS'
    );
  END IF;
END
$$ LANGUAGE plpgsql;

-- Ensure the enum has ALL expected labels from the Prisma schema.
-- Repeat a clause for each label you expect the type to have.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'Tribe' AND e.enumlabel = 'ROMANS'
  ) THEN
    ALTER TYPE "Tribe" ADD VALUE 'ROMANS';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'Tribe' AND e.enumlabel = 'TEUTONS'
  ) THEN
    ALTER TYPE "Tribe" ADD VALUE 'TEUTONS';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'Tribe' AND e.enumlabel = 'GAULS'
  ) THEN
    ALTER TYPE "Tribe" ADD VALUE 'GAULS';
  END IF;
END
$$ LANGUAGE plpgsql;

-- Guarded creation of "OperationType" enum
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'OperationType'
      AND n.nspname = current_schema()
  ) THEN
    -- Create if missing (use the EXACT labels from your original CREATE TYPE)
    CREATE TYPE "OperationType" AS ENUM (
      'ATTACK', 'DEFEND'
    );
  END IF;
END
$$ LANGUAGE plpgsql;

-- Ensure the enum has ALL expected labels from the Prisma schema.
-- Repeat a clause for each label you expect the type to have.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'OperationType' AND e.enumlabel = 'ATTACK'
  ) THEN
    ALTER TYPE "OperationType" ADD VALUE 'ATTACK';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'OperationType' AND e.enumlabel = 'DEFEND'
  ) THEN
    ALTER TYPE "OperationType" ADD VALUE 'DEFEND';
  END IF;
END
$$ LANGUAGE plpgsql;

-- CreateTable
CREATE TABLE "Player" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameLower" TEXT NOT NULL,
    "tribe" "Tribe",
    "keyHash" TEXT NOT NULL,
    "troopLevels" JSONB NOT NULL DEFAULT '{}',
    "totalTroops" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Player_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Village" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'Main',
    "x" INTEGER NOT NULL,
    "y" INTEGER NOT NULL,
    "troops" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Village_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Target" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "x" INTEGER NOT NULL,
    "y" INTEGER NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Target_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Operation" (
    "id" TEXT NOT NULL,
    "type" "OperationType" NOT NULL,
    "name" TEXT NOT NULL,
    "arriveAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Operation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OperationAssignment" (
    "id" TEXT NOT NULL,
    "operationId" TEXT NOT NULL,
    "attackerVillageId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OperationAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OperationRow" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "unitSpeedFph" DOUBLE PRECISION NOT NULL DEFAULT 6,
    "tsLevel" INTEGER NOT NULL DEFAULT 0,
    "serverSpeed" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "ruleset" TEXT NOT NULL DEFAULT 'KINGDOMS',
    "note" TEXT,
    "distance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "flightMs" INTEGER NOT NULL DEFAULT 0,
    "sendAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OperationRow_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Player_nameLower_key" ON "Player"("nameLower");

-- CreateIndex
CREATE INDEX "Player_tribe_idx" ON "Player"("tribe");

-- CreateIndex
CREATE UNIQUE INDEX "Village_playerId_x_y_key" ON "Village"("playerId", "x", "y");

-- CreateIndex
CREATE INDEX "Village_playerId_idx" ON "Village"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "Target_x_y_name_key" ON "Target"("x", "y", "name");

-- CreateIndex
CREATE INDEX "Target_x_y_idx" ON "Target"("x", "y");

-- CreateIndex
CREATE INDEX "OperationRow_assignmentId_idx" ON "OperationRow"("assignmentId");

-- AddForeignKey
ALTER TABLE "Village" ADD CONSTRAINT "Village_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationAssignment" ADD CONSTRAINT "OperationAssignment_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationAssignment" ADD CONSTRAINT "OperationAssignment_attackerVillageId_fkey" FOREIGN KEY ("attackerVillageId") REFERENCES "Village"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationRow" ADD CONSTRAINT "OperationRow_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "OperationAssignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationRow" ADD CONSTRAINT "OperationRow_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "Target"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
