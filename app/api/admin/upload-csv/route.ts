export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import sql from '@/lib/db'
import { SESSION_COOKIE } from '@/lib/auth'
import { parseSetupCSV } from '@/lib/parse-setup-csv'

async function checkAdmin() {
  const token = cookies().get(SESSION_COOKIE)?.value
  if (!token) return false
  const rows = await sql`SELECT email FROM sessions WHERE token = ${token} AND expires_at > now()`
  return rows.length > 0
}

export async function POST(req: NextRequest) {
  if (!await checkAdmin()) return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })

  const form = await req.formData()
  const file = form.get('file') as File | null
  const slug = form.get('slug') as string | null

  if (!file || !slug) return NextResponse.json({ ok: false, error: 'Missing file or slug' })

  const existing = await sql`SELECT data FROM roadmaps WHERE client_slug = ${slug}`
  if (!existing[0]) return NextResponse.json({ ok: false, error: `No roadmap found for ${slug}` })

  const csvText = await file.text()
  const { data: parsed, tasks } = parseSetupCSV(csvText)

  // Merge with existing data (preserve anything not in the CSV, e.g. hero photo)
  const rawData = existing[0].data
  const current = typeof rawData === 'string' ? JSON.parse(rawData) : rawData

  const updated = {
    ...current,
    ...(parsed.programme ? { programme: parsed.programme } : {}),
    client:    { ...current.client, ...parsed.client },
    period:    { ...current.period, ...parsed.period },
    ...(parsed.northStar ? { northStar: parsed.northStar } : {}),
    ...(parsed.now.length  ? { now:  parsed.now  } : {}),
    ...(parsed.then.length ? { then: parsed.then } : {}),
    ...(parsed.why?.quote  ? { why:  parsed.why  } : {}),
    ...(parsed.rhythm.length ? { rhythm: parsed.rhythm } : {}),
    dashboard: {
      ...current.dashboard,
      metrics: parsed.dashboard.metrics.filter((m: any) => m.metric),
    },
    ...(parsed.projects.length ? { projects: parsed.projects.map((p: any, i: number) => ({ ...(current.projects?.[i] || {}), ...p })) } : {}),
    ...(parsed.keyDates.length ? { keyDates: parsed.keyDates } : {}),
    social: {
      ...(current.social || {}),
      ...(parsed.social.strategy?.goal ? { strategy: parsed.social.strategy } : {}),
      ...(parsed.social.weeks.length   ? { weeks: parsed.social.weeks } : {}),
      ...(parsed.social.reelBank.length ? { reelBank: parsed.social.reelBank } : {}),
    },
    ...(parsed.note?.greeting ? { note: { ...(current.note || {}), ...parsed.note } } : {}),
  }

  await sql`UPDATE roadmaps SET data = ${JSON.stringify(updated)}::jsonb WHERE client_slug = ${slug}`

  // Sync tasks
  if (tasks.length > 0) {
    await sql`DELETE FROM client_tasks WHERE client_slug = ${slug}`
    for (const t of tasks) {
      await sql`
        INSERT INTO client_tasks (task_id, client_slug, project, owner, type, title, detail, week_start, due_date, milestone, status, released)
        VALUES (
          ${t.id}, ${slug}, ${t.project}, ${t.owner}, ${'task'},
          ${t.title}, ${t.detail || ''},
          ${t.week || null}, ${t.due || null},
          ${''}, ${t.status || 'pending'}, ${true}
        )
      `
    }
  }

  return NextResponse.json({
    ok: true,
    imported: {
      tasks:        tasks.length,
      metrics:      parsed.dashboard.metrics.filter((m: any) => m.metric).length,
      socialWeeks:  parsed.social.weeks.length,
      reels:        parsed.social.reelBank.length,
      keyDates:     parsed.keyDates.length,
    }
  })
}
