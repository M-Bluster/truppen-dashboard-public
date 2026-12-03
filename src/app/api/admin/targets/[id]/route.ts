export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { requireAdmin } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { updateTargetSchema } from '@/lib/validators'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized
  const routeParams = await params

  const parsed = updateTargetSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  const target = await db.target.update({
    where: { id: routeParams.id },
    data: parsed.data
  })
  return NextResponse.json({ target })
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized
  const routeParams = await params

  await db.target.delete({ where: { id: routeParams.id } })
  return NextResponse.json({ success: true })
}
