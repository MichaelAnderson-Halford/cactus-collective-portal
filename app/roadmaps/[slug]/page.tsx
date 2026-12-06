export const dynamic = 'force-dynamic'

import { notFound } from 'next/navigation'
import { headers, cookies } from 'next/headers'
import sql from '@/lib/db'
import { SESSION_COOKIE, CLIENT_SESSION_COOKIE } from '@/lib/auth'
import { redirect } from 'next/navigation'


export default async function RoadmapPage({ params }: { params: { slug: string } }) {
  const { slug } = params

  headers() // force no caching
  const roadmapRows = await sql`SELECT data FROM roadmaps WHERE client_slug = ${slug}`
  if (!roadmapRows[0]) notFound()

  const rawData = roadmapRows[0].data
  const data = typeof rawData === 'string' ? JSON.parse(rawData) : rawData
  // Try client_tasks first (new format), fall back to roadmap_tasks
  const clientTaskRows = await sql`SELECT task_id as id, client_slug, project, owner, type, title, detail, week_start::text as week, due_date::text as due, milestone, source, released, status FROM client_tasks WHERE client_slug = ${slug} ORDER BY due_date ASC`.catch(() => [])
  const tasks = clientTaskRows.length > 0
    ? clientTaskRows
    : await sql`SELECT id, client_slug, project, owner, type, title, detail, week::text as week, due::text as due, milestone, source, released, status FROM roadmap_tasks WHERE client_slug = ${slug} ORDER BY roadmap_tasks.due ASC`
  const checkins = await sql`SELECT id, client_slug, week_start::text AS week_start, rating, wins, challenges, numbers FROM checkins WHERE client_slug = ${slug} ORDER BY created_at DESC LIMIT 10`
  const socialTicks = await sql`SELECT item_type, item_id, done FROM social_ticks WHERE client_slug = ${slug}`

  // Build a lean data object — only pass what Portal actually uses
  // This avoids Next.js prop serialization issues with very large JSONB
  const portalData = {
    programme: data.programme,
    client: data.client,
    period: data.period,
    meta: data.meta,
    theme: data.theme,
    hero: data.hero,
    northStar: data.northStar,
    note: data.note,
    why: data.why,
    now: data.now,
    then: data.then,
    datesIntro: data.datesIntro,
    keyDates: data.keyDates,
    numbersIntro: data.numbersIntro,
    numbers: data.numbers,
    pace: data.pace,
    paceNote: data.paceNote,
    rhythm: data.rhythm,
    projectsIntro: data.projectsIntro,
    projects: data.projects,
    visibility: data.visibility,
    cadence: data.cadence,
    closing: data.closing,
    dashboard: data.dashboard,
    metrics: data.metrics,
    social: {
      method: data.social?.method,
      strategy: data.social?.strategy ? (({ proofBank, research, ...s }: any) => s)(data.social.strategy) : null,
      weeks: (data.social?.weeks || []).map(({ proofBank, research, ...w }: any) => w),
      reelBank: (data.social?.reelBank || []).map((m: any) => ({
        ...m,
        reels: (m.reels || []).map(({ scaffold, shots, needs, ...r }: any) => r)
      })),
    },
  }

  const { default: Portal } = await import('./Portal')

  // Check admin session
  const sessionToken = cookies().get(SESSION_COOKIE)?.value
  let isAdmin = false
  if (sessionToken) {
    const sess = await sql`SELECT email FROM sessions WHERE token = ${sessionToken} AND expires_at > now()`
    isAdmin = sess.length > 0
  }

  // Check client session — must be logged in as THIS client (or admin)
  if (!isAdmin) {
    const clientToken = cookies().get(CLIENT_SESSION_COOKIE)?.value
    if (!clientToken) {
      redirect(`/login?next=/roadmaps/${slug}`)
    }
    const clientSess = await sql`SELECT client_slug FROM client_sessions WHERE token = ${clientToken} AND expires_at > now()`
    if (!clientSess[0] || clientSess[0].client_slug !== slug) {
      redirect(`/login?next=/roadmaps/${slug}`)
    }
  }

  return <Portal data={portalData} tasks={tasks as any} checkins={checkins as any} slug={slug} socialTicks={socialTicks as any} isAdmin={isAdmin} />
}
