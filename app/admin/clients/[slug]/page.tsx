import { cookies } from 'next/headers'
import { redirect, notFound } from 'next/navigation'
import sql from '@/lib/db'
import { SESSION_COOKIE } from '@/lib/auth'
import ClientSetupForm from './ClientSetupForm'

export const dynamic = 'force-dynamic'

async function getSession() {
  const token = cookies().get(SESSION_COOKIE)?.value
  if (!token) return null
  const rows = await sql`SELECT email FROM sessions WHERE token = ${token} AND expires_at > now()`
  return (rows as any[])[0]?.email || null
}

export default async function ClientSetupPage({ params }: { params: { slug: string } }) {
  const email = await getSession()
  if (!email) redirect('/admin/login')

  const { slug } = params

  const rows = await sql`SELECT data FROM roadmaps WHERE client_slug = ${slug}` as any[]
  if (!rows[0]) notFound()

  const rawData = rows[0].data
  const data = typeof rawData === 'string' ? JSON.parse(rawData) : rawData

  const clientProfile = await sql`SELECT name, business, email FROM client_profiles WHERE slug = ${slug}` as any[]

  return (
    <div style={{ minHeight: '100vh', background: '#f4efe5' }}>
      <nav style={{ background: '#183a2b', padding: '12px 32px', display: 'flex', alignItems: 'center', gap: 16 }}>
        <img src="/img/logo.png" alt="Cactus Collective" style={{ height: 44 }} />
        <a href="/admin" style={{ color: 'rgba(244,239,229,.55)', fontSize: 13, textDecoration: 'none', marginLeft: 8 }}>← All clients</a>
        <span style={{ color: 'rgba(244,239,229,.5)', margin: '0 auto 0 auto', fontSize: 13, fontFamily: 'IBM Plex Mono, monospace' }}>{email}</span>
        <a href="/api/admin/logout" style={{ color: 'rgba(244,239,229,.55)', fontSize: 13, textDecoration: 'none' }}>Sign out</a>
      </nav>

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '48px 24px' }}>
        <div style={{ marginBottom: 36 }}>
          <p style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 11, color: '#6a7f71', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
            Client setup
          </p>
          <h1 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 32, margin: 0, textTransform: 'uppercase' }}>
            {clientProfile[0]?.name || slug}
          </h1>
          {clientProfile[0]?.business && (
            <p style={{ color: '#6a7f71', marginTop: 4 }}>{clientProfile[0].business}</p>
          )}
        </div>

        <ClientSetupForm slug={slug} data={data} />
      </div>
    </div>
  )
}
