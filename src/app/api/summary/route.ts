import { requireAdmin } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized

  const totalPlayers = await db.player.count()
  const players = await db.player.findMany({
    where: { tribe: { not: null } },
    select: { tribe: true, troops: true }
  })
  
  const allPlayers = await db.player.findMany({
    orderBy: [{ tribe: 'asc' }, { nameLower: 'asc' }],
    select: {
      id: true,
      name: true,
      tribe: true,
      troops: true,
      totalTroops: true,
      createdAt: true,
      updatedAt: true
    }
  })
  
  const byTribe: Record<string, { players: number, troops: Record<string, number> }> = {}
  
  for (const player of players) {
    if (!player.tribe) continue
    
    if (!byTribe[player.tribe]) {
      byTribe[player.tribe] = { players: 0, troops: {} }
    }
    
    byTribe[player.tribe].players++
    
    // Sum up individual troop types
    const troops = player.troops as Record<string, number> || {}
    for (const [unitType, count] of Object.entries(troops)) {
      if (typeof count === 'number' && count > 0) {
        byTribe[player.tribe].troops[unitType] = (byTribe[player.tribe].troops[unitType] || 0) + count
      }
    }
  }
  
  return NextResponse.json({ totalPlayers, byTribe, players: allPlayers })
}
