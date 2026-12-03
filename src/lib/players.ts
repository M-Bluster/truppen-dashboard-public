import { db } from '@/lib/db'

function sumTroops(troops: Record<string, number>): number {
  return Object.values(troops).reduce((sum, count) => sum + (count || 0), 0)
}

export async function recalcPlayerTotalTroops(playerId: string) {
  const villages = await db.village.findMany({
    where: { playerId }, 
    select: { troops: true }
  })
  const total = villages.reduce((acc, v) => acc + sumTroops(v.troops as any), 0)
  await db.player.update({ where: { id: playerId }, data: { totalTroops: total } })
}
