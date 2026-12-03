export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { setSessionOnResponse, clearSessionOnResponse } from '@/lib/auth'

export async function POST(req: Request) {
  const { username, password } = await req.json().catch(() => ({}))

  const ADMIN_USERNAME = process.env.ADMIN_USERNAME
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD

  if (!ADMIN_USERNAME || !ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Server not configured' }, { status: 500 })
  }
  if (!username || !password) {
    return NextResponse.json({ error: 'Missing username or password' }, { status: 400 })
  }
  if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
  }

  const res = NextResponse.json({ ok: true })
  await setSessionOnResponse(res, { role: 'admin' })
  return res
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  await clearSessionOnResponse(res)
  return res
}
