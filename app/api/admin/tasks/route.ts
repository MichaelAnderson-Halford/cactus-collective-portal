export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { neon } from '@neondatabase/serverless'
import { cookies } from 'next/headers'
import sql from '@/lib/db'
import { SESSION_COOKIE } from '@/lib/auth'

async function checkAdmin() {
  const token = cookies().get(SESSION_COOKIE)?.value
  if (!token) return false
  const rows = await sql`SELECT email FROM sessions WHERE token = ${token} AND expires_at > now()`
  return rows.length > 0
}

export async function PATCH(req: NextRequest) {
  if (!await checkAdmin()) return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  const { slug, taskId, title, due, owner, status, detail } = await req.json()
  const db = neon(process.env.DATABASE_URL!)
  // Try client_tasks first
  const updated = await db(`UPDATE client_tasks SET ${[title&&'title=$2',due&&'due_date=$3',owner&&'owner=$4',status&&'status=$5',detail&&'detail=$6'].filter(Boolean).join(',')} WHERE task_id=$1 AND client_slug='${slug}' RETURNING task_id`.replace(/\$(\d)/g, (_,n) => `$${n}`), [taskId, title, due, owner, status, detail].filter((v,i) => i===0||v!==undefined))
    .catch(() => [])
  if (!updated.length) {
    await sql`UPDATE roadmap_tasks SET title=${title}, owner=${owner}, status=${status}, detail=${detail} WHERE id=${taskId} AND client_slug=${slug}`
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest) {
  if (!await checkAdmin()) return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  const { slug, taskId } = await req.json()
  await sql`DELETE FROM client_tasks WHERE task_id=${taskId} AND client_slug=${slug}`.catch(() => null)
  await sql`DELETE FROM roadmap_tasks WHERE id=${taskId} AND client_slug=${slug}`.catch(() => null)
  return NextResponse.json({ ok: true })
}

export async function POST(req: NextRequest) {
  if (!await checkAdmin()) return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  const { slug, project, task } = await req.json()
  await sql`INSERT INTO client_tasks (task_id, client_slug, project, owner, type, title, detail, week_start, due_date, status) VALUES (${task.id}, ${slug}, ${project}, ${task.owner}, ${task.type}, ${task.title}, ${task.detail}, ${task.week}, ${task.due||null}, ${task.status})`.catch(() => null)
  return NextResponse.json({ ok: true })
}
