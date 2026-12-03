export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { clearSessionOnResponse } from '@/lib/auth'

export async function POST() {
  try {
    const response = NextResponse.json({ success: true })
    await clearSessionOnResponse(response)
    return response
  } catch (error) {
    console.error('Admin logout error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
