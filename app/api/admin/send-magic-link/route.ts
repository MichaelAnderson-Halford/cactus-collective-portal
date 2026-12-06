export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { randomBytes } from 'crypto'
import sql from '@/lib/db'
import { ADMIN_EMAILS } from '@/lib/auth'

// Lazy init — avoids build-time failure when env vars aren't present
let resend: Resend
function getResend() {
  if (!resend) resend = new Resend(process.env.RESEND_API_KEY)
  return resend
}

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()
    const normalised = email?.trim().toLowerCase()

    if (!ADMIN_EMAILS.includes(normalised)) {
      // Don't reveal who is/isn't allowed
      return NextResponse.json({ ok: true })
    }

    // Create table if needed
    await sql`
      CREATE TABLE IF NOT EXISTS magic_links (
        token TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        used BOOLEAN DEFAULT false,
        created_at TIMESTAMPTZ DEFAULT now()
      )
    `

    const token = randomBytes(32).toString('hex')
    const expires = new Date(Date.now() + 15 * 60 * 1000) // 15 min

    await sql`
      INSERT INTO magic_links (token, email, expires_at)
      VALUES (${token}, ${normalised}, ${expires.toISOString()})
    `

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://portal.cactus-collective.co.uk'
    const link = `${baseUrl}/api/admin/verify?token=${token}`

    await getResend().emails.send({
      from: 'Cactus Collective <portal@cactus-collective.co.uk>',
      to: normalised,
      subject: 'Your Cactus portal login link',
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:40px 24px">
          <img src="${baseUrl}/img/logo.png" alt="Cactus Collective" style="height:48px;margin-bottom:24px" />
          <h1 style="font-size:24px;margin:0 0 12px">Your login link</h1>
          <p style="color:#46614f;margin:0 0 24px">Click the button below to sign in to the Cactus client portal. This link expires in 15 minutes.</p>
          <a href="${link}" style="display:inline-block;background:#183a2b;color:#fff;text-decoration:none;padding:14px 28px;border-radius:8px;font-weight:700;font-size:15px">Sign in to portal</a>
          <p style="color:#93a296;font-size:13px;margin:24px 0 0">If you didn't request this, ignore it — nothing will happen.</p>
        </div>
      `,
    })

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error(e)
    return NextResponse.json({ ok: false, error: e.message })
  }
}
