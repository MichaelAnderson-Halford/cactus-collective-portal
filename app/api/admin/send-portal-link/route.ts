export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { Resend } from 'resend'
import sql from '@/lib/db'
import { SESSION_COOKIE } from '@/lib/auth'

async function checkAdmin() {
  const token = cookies().get(SESSION_COOKIE)?.value
  if (!token) return false
  const rows = await sql`SELECT email FROM sessions WHERE token = ${token} AND expires_at > now()`
  return rows.length > 0
}

let resend: Resend
function getResend() {
  if (!resend) resend = new Resend(process.env.RESEND_API_KEY)
  return resend
}

export async function POST(req: NextRequest) {
  if (!await checkAdmin()) return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })

  const { slug, email, firstName } = await req.json()
  if (!slug || !email) return NextResponse.json({ ok: false, error: 'Missing slug or email' })

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://portal.cactus-collective.co.uk'
  const portalUrl = `${baseUrl}/login`
  const name = firstName || 'there'

  await getResend().emails.send({
    from: 'Ben at Cactus Collective <portal@cactus-collective.co.uk>',
    to: email,
    subject: `${firstName ? `${firstName}, your` : 'Your'} Cactus portal is ready`,
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:0">
        <!-- Header -->
        <div style="background:#183A2B;padding:32px 40px 28px;border-radius:16px 16px 0 0">
          <img src="${baseUrl}/img/logo.png" alt="Cactus Collective" style="height:44px;display:block" />
        </div>
        <!-- Body -->
        <div style="background:#ffffff;padding:36px 40px;border-radius:0 0 16px 16px;border:1px solid #e8ebe4;border-top:none">
          <h1 style="font-size:26px;font-weight:900;color:#183A2B;margin:0 0 16px;text-transform:uppercase;letter-spacing:-0.01em">
            Hi ${name}, your portal is ready.
          </h1>
          <p style="color:#46614f;font-size:16px;line-height:1.6;margin:0 0 24px">
            Your Cactus Collective client portal is live. This is your home for your 90-day roadmap, tasks, weekly check-ins and everything we're building together.
          </p>
          <a href="${portalUrl}" style="display:inline-block;background:#183A2B;color:#A2C202;text-decoration:none;padding:16px 32px;border-radius:10px;font-weight:700;font-size:15px;letter-spacing:0.04em;text-transform:uppercase">
            Open my portal →
          </a>
          <p style="color:#93a296;font-size:13px;margin:28px 0 0;line-height:1.6">
            Bookmark this link — it's your direct access to the portal. If you have any questions, just reply to this email.
          </p>
          <div style="border-top:1px solid #f0f0ec;margin-top:28px;padding-top:20px">
            <p style="color:#93a296;font-size:13px;margin:0">Ben &amp; the Cactus team</p>
          </div>
        </div>
      </div>
    `,
  })

  return NextResponse.json({ ok: true })
}
