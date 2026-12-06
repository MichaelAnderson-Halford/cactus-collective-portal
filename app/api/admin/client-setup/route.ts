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

  const { slug, programme, client, period, northStar, now, then: then_, why, rhythm,
          dashboard, projects, keyDates, _tasks, social, note } = await req.json()

  if (!slug) return NextResponse.json({ ok: false, error: 'No slug' })

  // Merge into existing roadmap JSON
  const existing = await sql`SELECT data FROM roadmaps WHERE client_slug = ${slug}`
  if (!existing[0]) return NextResponse.json({ ok: false, error: 'Client not found' })

  const rawData = existing[0].data
  const current = typeof rawData === 'string' ? JSON.parse(rawData) : rawData

  const updated = {
    ...current,
    ...(programme !== undefined ? { programme }  : {}),
    ...(client    ? { client: { ...current.client, ...client } } : {}),
    ...(period    ? { period: { ...current.period, ...period } } : {}),
    ...(northStar !== undefined ? { northStar } : {}),
    ...(now       !== undefined ? { now }       : {}),
    ...(then_     !== undefined ? { then: then_ } : {}),
    ...(why       !== undefined ? { why }       : {}),
    ...(rhythm    !== undefined ? { rhythm }    : {}),
    ...(dashboard ? { dashboard: { ...current.dashboard, ...dashboard } } : {}),
    ...(projects  ? { projects: projects.map((p: any, i: number) => ({ ...(current.projects?.[i] || {}), ...p })) } : {}),
    ...(keyDates  !== undefined ? { keyDates }  : {}),
    ...(social    !== undefined ? { social }    : {}),
    ...(note      ? { note: { ...current.note, ...note } } : {}),
  }

  await sql`UPDATE roadmaps SET data = ${JSON.stringify(updated)}::jsonb WHERE client_slug = ${slug}`

  // Sync tasks into client_tasks table
  if (_tasks && Array.isArray(_tasks)) {
    // Delete all existing tasks for this client and re-insert
    // (simplest approach — tasks come with IDs from the form)
    await sql`DELETE FROM client_tasks WHERE client_slug = ${slug}`

    if (_tasks.length > 0) {
      for (const t of _tasks) {
        await sql`
          INSERT INTO client_tasks (task_id, client_slug, project, owner, type, title, detail, week_start, due_date, milestone, status, released)
          VALUES (
            ${t.id || `task-${Date.now()}-${Math.random()}`},
            ${slug},
            ${t.project || 1},
            ${t.owner || 'Cactus'},
            ${'task'},
            ${t.title},
            ${t.detail || ''},
            ${t.week || null},
            ${t.due || null},
            ${''},
            ${t.status || 'pending'},
            ${true}
          )
        `
      }
    }
  }

  return NextResponse.json({ ok: true })
}
