export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { playerLoginSchema } from '@/lib/validators'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { setSessionOnResponse, clearSessionOnResponse } from '@/lib/auth'

export async function POST(req: Request) {
  const json = await req.json().catch(() => ({}))
  const parse = playerLoginSchema.safeParse(json)
  if (!parse.success) return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })

  const { name, key } = parse.data
  const player = await db.player.findUnique({ where: { nameLower: name.toLowerCase() } })
  if (!player) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })

  const ok = await bcrypt.compare(key, player.keyHash)
  if (!ok) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })

  const res = NextResponse.json({ ok: true })
  await setSessionOnResponse(res, { role: 'player', playerId: player.id })
  return res
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  await clearSessionOnResponse(res)
  return res
}
