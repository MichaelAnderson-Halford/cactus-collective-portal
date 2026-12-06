export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { randomBytes } from 'crypto'
import sql from '@/lib/db'
import { CLIENT_SESSION_COOKIE, SESSION_DAYS } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token')
  if (!token) return NextResponse.redirect(new URL('/login?error=invalid', req.url))

  const links = await sql`
    SELECT client_slug, email, used FROM client_magic_links
    WHERE token = ${token}
  `
  if (!links[0])  return NextResponse.redirect(new URL('/login?error=invalid', req.url))
  if (links[0].used) return NextResponse.redirect(new URL('/login?error=used', req.url))

  const link = links[0]
  if (new Date(link.expires_at) < new Date()) {
    return NextResponse.redirect(new URL('/login?error=expired', req.url))
  }

  // Mark used
  await sql`UPDATE client_magic_links SET used = true WHERE token = ${token}`

  // Create client session
  const sessionToken = randomBytes(32).toString('hex')
  const expires      = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)

  await sql`
    INSERT INTO client_sessions (token, client_slug, email, expires_at)
    VALUES (${sessionToken}, ${link.client_slug}, ${link.email}, ${expires.toISOString()})
  `

  const res = NextResponse.redirect(new URL(`/roadmaps/${link.client_slug}`, req.url))
  res.cookies.set(CLIENT_SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    expires,
    path: '/',
  })
  return res
}
