export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { requireAdmin } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized
  const routeParams = await params

  const operation = await db.operation.findUnique({
    where: { id: routeParams.id },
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
    }
  })
  
  if (!operation) {
    return NextResponse.json({ error: 'Operation not found' }, { status: 404 })
  }
  
  return NextResponse.json({ operation })
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized
  const routeParams = await params

  await db.operation.delete({ where: { id: routeParams.id } })
  return NextResponse.json({ success: true })
}
