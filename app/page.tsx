import { currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { ADMIN_EMAILS } from '@/lib/auth'
import sql from '@/lib/db'

export default async function Home() {
  const user = await currentUser()
  if (!user) redirect('/sign-in')

  const email = user.emailAddresses[0]?.emailAddress || ''

  if (ADMIN_EMAILS.includes(email)) {
    redirect('/admin')
  }

  // Find client by email
  const rows = await sql`SELECT slug FROM client_profiles WHERE email = ${email}`
  if (rows[0]?.slug) {
    redirect(`/roadmaps/${rows[0].slug}`)
  }

  return (
    <div style={{ padding: 40, textAlign: 'center' }}>
      <h1>Welcome</h1>
      <p>No portal found for {email}. Please contact your Cactus team.</p>
    </div>
  )
}
