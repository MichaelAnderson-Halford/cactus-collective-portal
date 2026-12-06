export const dynamic = 'force-dynamic'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import sql from '@/lib/db'
import { SESSION_COOKIE } from '@/lib/auth'

async function getSession() {
  const token = cookies().get(SESSION_COOKIE)?.value
  if (!token) return null
  const rows = await sql`
    SELECT email FROM sessions
    WHERE token = ${token} AND expires_at > now()
  `
  return rows[0]?.email || null
}

export default async function AdminPage() {
  const email = await getSession()
  if (!email) redirect('/admin/login')

  const clients = await sql`SELECT slug, name, business, email FROM client_profiles ORDER BY name ASC`

  return (
    <div style={{ minHeight: '100vh', background: '#f4efe5' }}>
      <nav style={{ background: '#183a2b', padding: '12px 32px', display: 'flex', alignItems: 'center', gap: 16 }}>
        <img src="/img/logo.png" alt="Cactus Collective" style={{ height: 44 }} />
        <span style={{ color: 'rgba(244,239,229,.5)', margin: '0 auto 0 16px', fontSize: 13, fontFamily: 'IBM Plex Mono, monospace' }}>{email}</span>
        <a href="/api/admin/logout" style={{ color: 'rgba(244,239,229,.7)', fontSize: 13, textDecoration: 'none' }}>Sign out</a>
      </nav>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '48px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
          <div>
            <h1 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 36, margin: 0, textTransform: 'uppercase' }}>Clients</h1>
            <p style={{ color: '#6a7f71', margin: '4px 0 0' }}>{clients.length} active client{clients.length !== 1 ? 's' : ''}</p>
          </div>
          <a href="/admin/upload" style={{ background: '#183a2b', color: '#fff', padding: '10px 20px', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: 14 }}>
            Upload data
          </a>
        </div>

        <div style={{ display: 'grid', gap: 12 }}>
          {clients.map((c: any) => (
            <div key={c.slug}
              style={{ background: '#fff', borderRadius: 12, padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '2px solid #e8ebe4' }}
            >
              <div>
                <div style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 18, textTransform: 'uppercase' }}>{c.name}</div>
                <div style={{ color: '#6a7f71', fontSize: 14, marginTop: 2 }}>{c.business}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ color: '#93a296', fontSize: 13 }}>{c.email}</span>
                <a href={`/admin/clients/${c.slug}`}
                  style={{ background: '#f4efe5', color: '#183a2b', fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 999, border: '1.5px solid #d8dbd4', textDecoration: 'none' }}>
                  Setup
                </a>
                <a href={`/roadmaps/${c.slug}`}
                  style={{ background: '#a2c202', color: '#183a2b', fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 999, textDecoration: 'none' }}>
                  View portal →
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
