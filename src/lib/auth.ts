import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { SignJWT, jwtVerify } from 'jose'

function getSecret(): Uint8Array {
  const value = process.env.JWT_SECRET
  if (!value) {
    throw new Error('Missing JWT_SECRET environment variable')
  }
  return new TextEncoder().encode(value)
}
const COOKIE_NAME = 'session'
const BASE_COOKIE = { httpOnly: true, secure: true, sameSite: 'lax' as const, path: '/' }

export type AdminSession = { role: 'admin' }
export type PlayerSession = { role: 'player', playerId: string }
export type Session = AdminSession | PlayerSession

async function issueToken(session: Session) {
  return await new SignJWT(session)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecret())
}

// Use this INSIDE route handlers to set the cookie
export async function setSessionOnResponse(res: NextResponse, session: Session) {
  const token = await issueToken(session)
  res.cookies.set(COOKIE_NAME, token, { ...BASE_COOKIE, maxAge: 60 * 60 * 24 * 7 })
  return res
}

// Use this INSIDE route handlers to clear the cookie
export async function clearSessionOnResponse(res: NextResponse) {
  res.cookies.set(COOKIE_NAME, '', { ...BASE_COOKIE, maxAge: 0 })
  return res
}

// Safe to READ in route handlers or server actions
export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, getSecret())
    return payload as Session
  } catch {
    return null
  }
}

export async function requireAdmin(): Promise<NextResponse | null> {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  return null
}
