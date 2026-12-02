import { notFound } from 'next/navigation'
import sql from '@/lib/db'

export const dynamic = 'force-dynamic'

export default async function RoadmapPage({ params }: { params: { slug: string } }) {
  const { slug } = params

  const roadmapRows = await sql`SELECT data FROM roadmaps WHERE client_slug = ${slug}`
  if (!roadmapRows[0]) notFound()

  const data = roadmapRows[0].data
  // Try client_tasks first (new format), fall back to roadmap_tasks
  const clientTaskRows = await sql`SELECT task_id as id, client_slug, project, owner, type, title, detail, week_start::text as week, due_date::text as due, milestone, source, released, status FROM client_tasks WHERE client_slug = ${slug} ORDER BY due_date ASC`.catch(() => [])
  const tasks = clientTaskRows.length > 0
    ? clientTaskRows
    : await sql`SELECT id, client_slug, project, owner, type, title, detail, week::text as week, due::text as due, milestone, source, released, status FROM roadmap_tasks WHERE client_slug = ${slug} ORDER BY roadmap_tasks.due ASC`
  const checkins = await sql`SELECT * FROM checkins WHERE client_slug = ${slug} ORDER BY created_at DESC LIMIT 10`
  const socialTicks = await sql`SELECT item_type, item_id, done FROM social_ticks WHERE client_slug = ${slug}`

  // Strip heavy fields to keep data under Next.js serialization limits
  if (data.social?.weeks) {
    data.social.weeks = data.social.weeks.map((w: any) => {
      const { proofBank, research, ...clean } = w
      return clean
    })
  }
  // Strip reel bank scaffold (very large) - keep just the summary fields
  if (data.social?.reelBank) {
    data.social.reelBank = data.social.reelBank.map((m: any) => ({
      ...m,
      reels: (m.reels || []).map(({ scaffold, shots, needs, ...r }: any) => r)
    }))
  }
  // Strip social strategy proofBank
  if (data.social?.strategy?.proofBank) delete data.social.strategy.proofBank

  const { default: Portal } = await import('./Portal')

  return <Portal data={data} tasks={tasks as any} checkins={checkins as any} slug={slug} socialTicks={socialTicks as any} />
}
