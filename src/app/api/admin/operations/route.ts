export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { requireAdmin } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { travianDistance, travelHours, msFromHours } from '@/lib/travel'
import { WORLD_SIZE, DEFAULT_RULESET, DEFAULT_SERVER_SPEED } from '@/lib/config'

export async function GET() {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized

  const operations = await db.operation.findMany({
    include: {
      assignments: {
        include: {
          attackerVillage: {
            include: { player: { omit: { keyHash: true } } }
          },
          rows: {
            include: { target: true }
          }
        }
      }
    },
    orderBy: { arriveAt: 'desc' }
  })
  return NextResponse.json({ operations })
}

export async function POST(req: Request) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized

  const body = await req.json()
  const { type, name, arriveAt, attackerVillageIds, targetIds } = body
  
  // Create the operation
  const operation = await db.operation.create({
    data: { type, name, arriveAt: new Date(arriveAt) }
  })
  
  // Create assignments and rows
  for (const villageId of attackerVillageIds) {
    const assignment = await db.operationAssignment.create({
      data: {
        operationId: operation.id,
        attackerVillageId: villageId
      }
    })
    
    // Get village coordinates for distance calculations
    const village = await db.village.findUnique({
      where: { id: villageId },
      select: { x: true, y: true }
    })
    
    if (!village) continue
    
    // Create rows for each target
    for (const targetId of targetIds) {
      const target = await db.target.findUnique({
        where: { id: targetId },
        select: { x: true, y: true }
      })
      
      if (!target) continue
      
      // Calculate initial values
      const distance = travianDistance(
        { x: village.x, y: village.y },
        { x: target.x, y: target.y },
        WORLD_SIZE
      )
      
      const unitSpeedFph = 6 * DEFAULT_SERVER_SPEED
      const hours = travelHours(distance, unitSpeedFph, 0, DEFAULT_RULESET)
      const flightMs = msFromHours(hours)
      const sendAt = new Date(new Date(arriveAt).getTime() - flightMs)
      
      await db.operationRow.create({
        data: {
          assignmentId: assignment.id,
          targetId,
          unitSpeedFph: 6,
          tsLevel: 0,
          serverSpeed: DEFAULT_SERVER_SPEED,
          ruleset: DEFAULT_RULESET,
          distance,
          flightMs,
          sendAt
        }
      })
    }
  }
  
  return NextResponse.json({ operation })
}
