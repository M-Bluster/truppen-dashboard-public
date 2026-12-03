export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { requireAdmin } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { updateVillageSchema } from '@/lib/validators'
import { recalcPlayerTotalTroops } from '@/lib/players'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized
  const routeParams = await params

  const parsed = updateVillageSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  const village = await db.village.update({
    where: { id: routeParams.id },
    data: parsed.data
  })
  await recalcPlayerTotalTroops(village.playerId)
  return NextResponse.json({ village })
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized
  const routeParams = await params

  const village = await db.village.findUnique({
    where: { id: routeParams.id },
    select: { playerId: true }
  })
  
  if (!village) {
    return NextResponse.json({ error: 'Village not found' }, { status: 404 })
  }
  
  await db.village.delete({ where: { id: routeParams.id } })
  await recalcPlayerTotalTroops(village.playerId)
  return NextResponse.json({ success: true })
}
