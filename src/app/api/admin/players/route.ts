export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { requireAdmin } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { createPlayerSchema } from '@/lib/validators'
import { getDefaultTroopLevels } from '@/lib/tribes'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'

export async function GET() {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized

  const players = await db.player.findMany({ 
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
  return NextResponse.json({ players })
}

export async function POST(req: Request) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized

  const json = await req.json().catch(() => ({}))
  const parsed = createPlayerSchema.safeParse(json)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })

  const name = parsed.data.name.trim()
  const nameLower = name.toLowerCase()

  // Check if player already exists
  const existing = await db.player.findUnique({ where: { nameLower } })
  if (existing) {
    return NextResponse.json({ error: 'Player with this name already exists' }, { status: 400 })
  }

  const rawKey = crypto.randomBytes(12).toString('base64url') // ~16 chars URL-safe
  const keyHash = await bcrypt.hash(rawKey, 12)

  const player = await db.player.create({ 
    data: { 
      name, 
      nameLower, 
      keyHash,
      tribe: parsed.data.tribe || null,
      troops: {},
      troopLevels: parsed.data.tribe ? getDefaultTroopLevels(parsed.data.tribe) : {},
      totalTroops: 0
    } 
  })
  
  // Return the plaintext key ONCE so the admin can share it.
  return NextResponse.json({ 
    player: { 
      id: player.id, 
      name: player.name, 
      tribe: player.tribe, 
      totalTroops: player.totalTroops 
    }, 
    key: rawKey 
  })
}

export async function PATCH(req: Request) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized

  const json = await req.json().catch(() => ({}))
  const { playerId } = json
  
  if (!playerId) {
    return NextResponse.json({ error: 'Player ID required' }, { status: 400 })
  }

  // Generate new key
  const rawKey = crypto.randomBytes(12).toString('base64url')
  const keyHash = await bcrypt.hash(rawKey, 12)

  // Update player with new key
  const player = await db.player.update({
    where: { id: playerId },
    data: { keyHash },
    select: {
      id: true,
      name: true,
      tribe: true,
      totalTroops: true
    }
  })

  return NextResponse.json({ 
    player,
    key: rawKey 
  })
}
