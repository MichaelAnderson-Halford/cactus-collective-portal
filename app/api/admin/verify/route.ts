export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import sql from '@/lib/db'
import { SESSION_COOKIE, SESSION_DAYS } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token')

  if (!token) return NextResponse.redirect(new URL('/admin/login?error=invalid', req.url))

  try {
    const rows = await sql`
      SELECT email, expires_at, used FROM magic_links
      WHERE token = ${token}
    `
    const link = rows[0]

    if (!link) return NextResponse.redirect(new URL('/admin/login?error=invalid', req.url))
    if (link.used) return NextResponse.redirect(new URL('/admin/login?error=used', req.url))
    if (new Date(link.expires_at) < new Date()) return NextResponse.redirect(new URL('/admin/login?error=expired', req.url))

    // Mark used
    await sql`UPDATE magic_links SET used = true WHERE token = ${token}`

    // Create session
    await sql`
      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ DEFAULT now()
      )
    `
    const sessionToken = randomBytes(32).toString('hex')
    const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)

    await sql`
      INSERT INTO sessions (token, email, expires_at)
      VALUES (${sessionToken}, ${link.email}, ${expires.toISOString()})
    `

    const res = NextResponse.redirect(new URL('/admin', req.url))
    res.cookies.set(SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      expires,
      path: '/',
    })
    return res
  } catch (e: any) {
    console.error(e)
    return NextResponse.redirect(new URL('/admin/login?error=server', req.url))
  }
}
