export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { requireAdmin } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { updatePlayerSchema } from '@/lib/validators'
import { TRIBE_UNITS, sanitizeTroops, sumTroops, getDefaultTroopLevels } from '@/lib/tribes'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized
  const routeParams = await params

  const json = await req.json().catch(() => ({}))
  const parsed = updatePlayerSchema.safeParse(json)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })

  const data: any = {}
  if (parsed.data.name) {
    data.name = parsed.data.name
    data.nameLower = parsed.data.name.toLowerCase()
  }
  if (parsed.data.tribe !== undefined) data.tribe = parsed.data.tribe
  if (parsed.data.troops) {
    const player = await db.player.findUnique({ where: { id: routeParams.id } })
    if (!player) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const tribe = parsed.data.tribe ?? player.tribe
    if (!tribe) return NextResponse.json({ error: 'Set tribe first' }, { status: 400 })
    const clean = sanitizeTroops(tribe, parsed.data.troops)
    data.troops = clean
    data.totalTroops = sumTroops(clean)
  }
  if (parsed.data.troopLevels) {
    data.troopLevels = parsed.data.troopLevels
  }

  const updated = await db.player.update({ where: { id: routeParams.id }, data, omit: { keyHash: true } })
  return NextResponse.json({ player: updated })
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized
  const routeParams = await params

  await db.player.delete({ where: { id: routeParams.id } })
  return NextResponse.json({ ok: true })
}
