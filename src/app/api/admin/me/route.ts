import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const session = await getSession()

    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    return NextResponse.json({ role: 'admin' })
  } catch (error) {
    console.error('Admin me error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
