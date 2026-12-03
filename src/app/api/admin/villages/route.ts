export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { requireAdmin } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { createVillageSchema } from '@/lib/validators'
import { recalcPlayerTotalTroops } from '@/lib/players'

export async function GET() {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized

  const villages = await db.village.findMany({ 
    include: { player: { omit: { keyHash: true } } }
  })
  return NextResponse.json({ villages })
}

export async function POST(req: Request) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized

  const parsed = createVillageSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  const v = await db.village.create({ data: parsed.data })
  await recalcPlayerTotalTroops(v.playerId)
  return NextResponse.json({ village: v })
}
