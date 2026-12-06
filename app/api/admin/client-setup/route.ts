export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import sql from '@/lib/db'
import { SESSION_COOKIE } from '@/lib/auth'

async function checkAdmin() {
  const token = cookies().get(SESSION_COOKIE)?.value
  if (!token) return false
  const rows = await sql`SELECT email FROM sessions WHERE token = ${token} AND expires_at > now()`
  return rows.length > 0
}

export async function POST(req: NextRequest) {
  if (!await checkAdmin()) return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })

  const { slug, programme, client, period, northStar, dashboard, projects, keyDates, note } = await req.json()

  if (!slug) return NextResponse.json({ ok: false, error: 'No slug' })

  // Merge into existing data — only update the fields we control
  const existing = await sql`SELECT data FROM roadmaps WHERE client_slug = ${slug}`
  if (!existing[0]) return NextResponse.json({ ok: false, error: 'Client not found' })

  const rawData = existing[0].data
  const current = typeof rawData === 'string' ? JSON.parse(rawData) : rawData

  const updated = {
    ...current,
    ...(programme  ? { programme }  : {}),
    ...(client     ? { client: { ...current.client, ...client } } : {}),
    ...(period     ? { period: { ...current.period, ...period } } : {}),
    ...(northStar  !== undefined ? { northStar } : {}),
    ...(dashboard  ? { dashboard: { ...current.dashboard, ...dashboard } } : {}),
    ...(projects   ? { projects: projects.map((p: any, i: number) => ({ ...(current.projects?.[i] || {}), ...p })) } : {}),
    ...(keyDates   ? { keyDates } : {}),
    ...(note       ? { note: { ...current.note, ...note } } : {}),
  }

  await sql`UPDATE roadmaps SET data = ${JSON.stringify(updated)}::jsonb WHERE client_slug = ${slug}`

  return NextResponse.json({ ok: true })
}
