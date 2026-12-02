import { currentUser } from '@clerk/nextjs/server'
import { redirect, notFound } from 'next/navigation'
import { ADMIN_EMAILS } from '@/lib/auth'
import sql from '@/lib/db'

export default async function RoadmapPage({ params }: { params: { slug: string } }) {
  const user = await currentUser()
  if (!user) redirect('/sign-in')

  const email = user.emailAddresses[0]?.emailAddress || ''
  const { slug } = params

  const admin = ADMIN_EMAILS.includes(email)

  if (!admin) {
    // Check client owns this slug
    const rows = await sql`SELECT slug FROM client_profiles WHERE email = ${email} AND slug = ${slug}`
    if (!rows[0]) {
      redirect('/')
    }
  }

  const roadmapRows = await sql`SELECT data FROM roadmaps WHERE client_slug = ${slug}`
  if (!roadmapRows[0]) notFound()

  const data = roadmapRows[0].data
  const tasks = await sql`SELECT * FROM roadmap_tasks WHERE client_slug = ${slug} ORDER BY due ASC`
  const checkins = await sql`SELECT * FROM checkins WHERE client_slug = ${slug} ORDER BY created_at DESC LIMIT 10`
  const socialTicks = await sql`SELECT item_type, item_id, done FROM social_ticks WHERE client_slug = ${slug}`

  // Strip internal fields from social before passing to client
  if (data.social?.weeks) {
    data.social.weeks = data.social.weeks.map((w: any) => {
      const { proofBank, research, ...clean } = w
      return clean
    })
  }

  // Dynamically import Portal (client component)
  const { default: Portal } = await import('./Portal')

  return <Portal data={data} tasks={tasks as any} checkins={checkins as any} slug={slug} socialTicks={socialTicks as any} />
}
