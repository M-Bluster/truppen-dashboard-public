// scripts/check-enum-status.ts
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

async function checkEnumStatus() {
  try {
    console.log('🔍 Checking enum status...')
    
    // Check if we can connect to the database
    await db.$connect()
    console.log('✅ Database connection successful')
    
    // Check existing enums in current schema
    const enums = await db.$queryRaw`
      SELECT t.typname, e.enumlabel
      FROM pg_type t
      JOIN pg_enum e ON e.enumtypid = t.oid
      JOIN pg_namespace n ON n.oid = t.typnamespace
      WHERE n.nspname = current_schema()
      ORDER BY t.typname, e.enumsortorder
    ` as any[]
    
    console.log('\n📋 Existing enums:')
    if (enums.length === 0) {
      console.log('  No enums found')
    } else {
      const groupedEnums = enums.reduce<Record<string, string[]>>((acc, enumItem) => {
        if (!acc[enumItem.typname]) {
          acc[enumItem.typname] = []
        }
        acc[enumItem.typname].push(enumItem.enumlabel)
        return acc
      }, {} as Record<string, string[]>)
      
      Object.entries(groupedEnums).forEach(([typeName, labels]) => {
        console.log(`  ${typeName}: [${labels.join(', ')}]`)
      })
    }
    
    // Check expected enums from Prisma schema
    console.log('\n🎯 Expected enums from Prisma schema:')
    console.log('  Tribe: [ROMANS, TEUTONS, GAULS]')
    console.log('  OperationType: [ATTACK, DEFEND]')
    
    // Check if all expected enums exist
    const expectedEnums = {
      'Tribe': ['ROMANS', 'TEUTONS', 'GAULS'],
      'OperationType': ['ATTACK', 'DEFEND']
    }
    
    console.log('\n✅ Enum validation:')
    Object.entries(expectedEnums).forEach(([typeName, expectedLabels]) => {
      const existingLabels = enums
        .filter(e => e.typname === typeName)
        .map(e => e.enumlabel)
      
      const missingLabels = expectedLabels.filter(label => !existingLabels.includes(label))
      const extraLabels = existingLabels.filter(label => !expectedLabels.includes(label))
      
      if (missingLabels.length === 0 && extraLabels.length === 0) {
        console.log(`  ${typeName}: ✅ Complete`)
      } else {
        if (missingLabels.length > 0) {
          console.log(`  ${typeName}: ❌ Missing labels: [${missingLabels.join(', ')}]`)
        }
        if (extraLabels.length > 0) {
          console.log(`  ${typeName}: ⚠️ Extra labels: [${extraLabels.join(', ')}]`)
        }
      }
    })
    
  } catch (error) {
    console.error('❌ Error checking enum status:', error)
  } finally {
    await db.$disconnect()
  }
}

checkEnumStatus()
