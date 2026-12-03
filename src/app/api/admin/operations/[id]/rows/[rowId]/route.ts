export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { requireAdmin } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { travianDistance, travelHours, msFromHours } from '@/lib/travel'
import { WORLD_SIZE } from '@/lib/config'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string, rowId: string }>}) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized
  const routeParams = await params

  const payload = await req.json()
  const row = await db.operationRow.findUnique({ 
    where: { id: routeParams.rowId }, 
    include: {
      assignment: { 
        include: { 
          attackerVillage: true, 
          operation: true 
        } 
      },
      target: true,
    }
  })
  
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { unitSpeedFph, tsLevel, serverSpeed, ruleset, note } = payload
  const worldSpeedFph = unitSpeedFph * (serverSpeed ?? row.serverSpeed)
  const distance = travianDistance(
    { x: row.assignment.attackerVillage.x, y: row.assignment.attackerVillage.y },
    { x: row.target.x, y: row.target.y },
    WORLD_SIZE
  )
  const hours = travelHours(distance, worldSpeedFph, tsLevel ?? row.tsLevel, (ruleset ?? row.ruleset) as any)
  const flightMs = msFromHours(hours)
  const sendAt = new Date(new Date(row.assignment.operation.arriveAt).getTime() - flightMs)

  const updated = await db.operationRow.update({
    where: { id: row.id },
    data: {
      unitSpeedFph, tsLevel, serverSpeed, ruleset, note,
      distance, flightMs, sendAt
    }
  })
  return NextResponse.json({ row: updated })
}
