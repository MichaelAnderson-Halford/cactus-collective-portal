import { currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { ADMIN_EMAILS } from '@/lib/auth'
import sql from '@/lib/db'

export default async function AdminPage() {
  const user = await currentUser()
  if (!user) redirect('/sign-in')

  const email = user.emailAddresses[0]?.emailAddress || ''
  if (!ADMIN_EMAILS.includes(email)) redirect('/')

  const clients = await sql`SELECT * FROM client_profiles ORDER BY name ASC`

  return (
    <div style={{ padding: 40, fontFamily: 'system-ui, sans-serif' }}>
      <h1>Cactus Admin</h1>
      <p>Logged in as {email}</p>
      <h2>Clients ({clients.length})</h2>
      <ul>
        {clients.map((c: any) => (
          <li key={c.slug}>
            <a href={`/roadmaps/${c.slug}`}>{c.name}</a> — {c.email}
          </li>
        ))}
      </ul>
      <p style={{ color: '#888', marginTop: 40 }}>Full admin panel coming next.</p>
    </div>
  )
}
