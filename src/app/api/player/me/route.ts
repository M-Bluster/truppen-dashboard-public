export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import { TRIBES, sanitizeTroops, sumTroops, getDefaultTroopLevels } from '@/lib/tribes'

export async function GET() {
  const session = await getSession()
  if (!session || session.role !== 'player') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const player = await db.player.findUnique({ where: { id: session.playerId }, omit: { keyHash: true } })
  if (!player) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ player })
}

export async function PATCH(req: Request) {
  const session = await getSession()
  if (!session || session.role !== 'player') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const json = await req.json().catch(() => ({}))

  let data: any = {}
  if ('tribe' in json) {
    const tribe = json.tribe as (typeof TRIBES)[number] | null
    if (!tribe) return NextResponse.json({ error: 'Invalid tribe' }, { status: 400 })
    const current = await db.player.findUnique({ where: { id: session.playerId } })
    if (!current) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (current.tribe) {
      // lock tribe after first set (per requirement)
      return NextResponse.json({ error: 'Tribe already chosen' }, { status: 400 })
    }
    data.tribe = tribe
    data.troops = sanitizeTroops(tribe, {})
    data.troopLevels = getDefaultTroopLevels(tribe)
  }

  if ('troops' in json) {
    const current = await db.player.findUnique({ where: { id: session.playerId } })
    if (!current || !current.tribe) return NextResponse.json({ error: 'Choose tribe first' }, { status: 400 })
    const clean = sanitizeTroops(current.tribe, json.troops)
    data.troops = clean
    data.totalTroops = sumTroops(clean)
  }

  if ('troopLevels' in json) {
    data.troopLevels = json.troopLevels
  }

  const updated = await db.player.update({ where: { id: session.playerId }, data, omit: { keyHash: true } })
  return NextResponse.json({ player: updated })
}
