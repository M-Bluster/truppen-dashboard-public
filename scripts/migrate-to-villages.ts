// scripts/migrate-to-villages.ts
import { PrismaClient } from '@prisma/client'
import { recalcPlayerTotalTroops } from '@/lib/players'

const db = new PrismaClient()

async function run() {
  try {
    console.log('Starting migration to villages...')

    const players = await db.player.findMany({ include: { villages: true } })
    console.log(`Found ${players.length} players to migrate`)

    for (const p of players) {
      try {
        // @ts-ignore legacy column ensured in schema
        const legacyTroops = (p as any).troops ?? {}

        let villages = p.villages

        // Ensure at least one village exists; create Main if none
        if (!villages || villages.length === 0) {
          const created = await db.village.create({
            data: {
              playerId: p.id,
              name: 'Main',
              x: 0,
              y: 0,
              troops: legacyTroops,
            },
          })
          villages = [created]
          console.log(`Created main village for ${p.name}`)
        } else {
          // If village has empty troops but legacy has data, copy
          const first = villages[0]
          const hasVillageTroops = first.troops && Object.keys(first.troops as any).length > 0
          const hasLegacyTroops = legacyTroops && Object.keys(legacyTroops).length > 0
          if (!hasVillageTroops && hasLegacyTroops) {
            await db.village.update({ where: { id: first.id }, data: { troops: legacyTroops } })
            console.log(`Copied legacy troops into first village for ${p.name}`)
          }
        }

        // Recalculate totalTroops from villages
        await recalcPlayerTotalTroops(p.id)

        // Clear legacy column so it's safe to drop later
        await db.player.update({ where: { id: p.id }, data: { troops: {} as any } })
      } catch (error) {
        console.error(`❌ Error migrating player ${p.name}:`, error)
        // Continue with other players
      }
    }

    console.log('Village migration complete, legacy Player.troops cleared.')
  } catch (error) {
    console.error('Migration failed:', error)
    process.exit(1)
  }
}

run().finally(() => db.$disconnect())
