// scripts/check-migration-status.ts
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

async function checkStatus() {
  try {
    console.log('🔍 Checking migration status...')
    
    // Check if we can connect to the database
    await db.$connect()
    console.log('✅ Database connection successful')
    
    // Check migration table
    const migrations = await db.$queryRaw`
      SELECT id, name, started_at, finished_at, rolled_back_at, logs
      FROM _prisma_migrations
      ORDER BY started_at DESC
      LIMIT 10
    ` as any[]
    
    console.log('\n📋 Recent migrations:')
    migrations.forEach(migration => {
      const status = migration.finished_at ? '✅ Completed' : 
                    migration.rolled_back_at ? '❌ Rolled back' : 
                    '⏳ In progress'
      console.log(`  ${migration.name}: ${status}`)
      if (migration.logs) {
        console.log(`    Logs: ${migration.logs}`)
      }
    })
    
    // Check if our new tables exist
    const tables = await db.$queryRaw`
      SELECT tablename FROM pg_tables 
      WHERE schemaname = 'public' 
      AND tablename IN ('Village','Target','Operation','OperationAssignment','OperationRow')
    ` as any[]
    
    console.log('\n🏗️ New tables status:')
    const expectedTables = ['Village','Target','Operation','OperationAssignment','OperationRow']
    expectedTables.forEach(table => {
      const exists = tables.some(t => t.tablename === table)
      console.log(`  ${table}: ${exists ? '✅ Exists' : '❌ Missing'}`)
    })
    
    // Check players and villages
    const playerCount = await db.player.count()
    const villageCount = await db.village.count()
    
    console.log('\n👥 Data status:')
    console.log(`  Players: ${playerCount}`)
    console.log(`  Villages: ${villageCount}`)
    
  } catch (error) {
    console.error('❌ Error checking status:', error)
  } finally {
    await db.$disconnect()
  }
}

checkStatus()
