export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { requireAdmin } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { createTargetSchema } from '@/lib/validators'

export async function GET() {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized

  const targets = await db.target.findMany({
    orderBy: { createdAt: 'desc' }
  })
  return NextResponse.json({ targets })
}

export async function POST(req: Request) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized

  const parsed = createTargetSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  const target = await db.target.create({ data: parsed.data })
  return NextResponse.json({ target })
}
