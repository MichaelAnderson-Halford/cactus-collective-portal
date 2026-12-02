import { notFound } from 'next/navigation'
import sql from '@/lib/db'

export default async function RoadmapPage({ params }: { params: { slug: string } }) {
  const { slug } = params

  const roadmapRows = await sql`SELECT data FROM roadmaps WHERE client_slug = ${slug}`
  if (!roadmapRows[0]) notFound()

  const data = roadmapRows[0].data
  const tasks = await sql`
    SELECT task_id as id, client_slug, title, detail as description, due_date as due,
           status, owner, type, project, milestone, depends_on, week_start, source, released
    FROM client_tasks WHERE client_slug = ${slug} ORDER BY due_date ASC
  `.catch(() => sql`SELECT * FROM roadmap_tasks WHERE client_slug = ${slug} ORDER BY due ASC`)
  const checkins = await sql`SELECT * FROM checkins WHERE client_slug = ${slug} ORDER BY created_at DESC LIMIT 10`
  const socialTicks = await sql`SELECT item_type, item_id, done FROM social_ticks WHERE client_slug = ${slug}`

  if (data.social?.weeks) {
    data.social.weeks = data.social.weeks.map((w: any) => {
      const { proofBank, research, ...clean } = w
      return clean
    })
  }

  const { default: Portal } = await import('./Portal')

  return <Portal data={data} tasks={tasks as any} checkins={checkins as any} slug={slug} socialTicks={socialTicks as any} />
}
