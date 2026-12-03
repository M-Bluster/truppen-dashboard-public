import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_request: NextRequest) {
  try {
    const session = await getSession()
    
    if (!session || session.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get total players count
    const totalPlayers = await db.player.count()

    // Get total troops
    const totalTroopsResult = await db.player.aggregate({
      _sum: {
        totalTroops: true
      }
    })
    const totalTroops = totalTroopsResult._sum.totalTroops || 0

    // Get tribe distribution
    const tribeStats = await db.player.groupBy({
      by: ['tribe'],
      _count: {
        tribe: true
      }
    })

    const tribes = {
      ROMANS: 0,
      TEUTONS: 0,
      GAULS: 0,
      NONE: 0
    }

    tribeStats.forEach(stat => {
      const tribe = stat.tribe || 'NONE'
      tribes[tribe as keyof typeof tribes] = stat._count.tribe
    })

    return NextResponse.json({
      totalPlayers,
      totalTroops,
      tribes
    })
  } catch (error) {
    console.error('Admin stats error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

