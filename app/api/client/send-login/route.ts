export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { randomBytes } from 'crypto'
import sql from '@/lib/db'

let resend: Resend
function getResend() {
  if (!resend) resend = new Resend(process.env.RESEND_API_KEY)
  return resend
}

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()
    const normalised = email?.trim().toLowerCase()
    if (!normalised) return NextResponse.json({ ok: false, error: 'Email required' })

    // Check this email belongs to a client
    const client = await sql`SELECT slug, first, name FROM client_profiles WHERE lower(email) = ${normalised}`
    if (!client[0]) {
      // Don't reveal who is/isn't a client — just say ok
      return NextResponse.json({ ok: true })
    }

    const { slug, first, name } = client[0]
    const firstName = first || name?.split(' ')[0] || 'there'

    const token   = randomBytes(32).toString('hex')
    const expires = new Date(Date.now() + 15 * 60 * 1000)

    await sql`
      INSERT INTO client_magic_links (token, client_slug, email, expires_at)
      VALUES (${token}, ${slug}, ${normalised}, ${expires.toISOString()})
    `

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://portal.cactus-collective.co.uk'
    const link    = `${baseUrl}/api/client/verify?token=${token}`

    await getResend().emails.send({
      from: 'Ben at Cactus Collective <portal@cactus-collective.co.uk>',
      to: normalised,
      subject: 'Your Cactus portal login link',
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:40px 24px">
          <div style="background:#183A2B;padding:24px 28px;border-radius:12px;margin-bottom:28px">
            <img src="${baseUrl}/img/logo.png" alt="Cactus Collective" style="height:40px;display:block;filter:brightness(0) invert(1)" />
          </div>
          <h1 style="font-size:22px;font-weight:900;color:#183A2B;margin:0 0 12px;text-transform:uppercase">Hi ${firstName},</h1>
          <p style="color:#46614f;margin:0 0 24px;font-size:15px;line-height:1.6">Here's your login link for the Cactus portal. Click the button below — it expires in 15 minutes.</p>
          <a href="${link}" style="display:inline-block;background:#183A2B;color:#A2C202;text-decoration:none;padding:16px 32px;border-radius:10px;font-weight:700;font-size:15px;text-transform:uppercase;letter-spacing:0.04em">
            Open my portal →
          </a>
          <p style="color:#93a296;font-size:13px;margin:24px 0 0;line-height:1.6">If you didn't request this, ignore it — nothing will happen.</p>
        </div>
      `,
    })

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error(e)
    return NextResponse.json({ ok: false, error: e.message })
  }
}
