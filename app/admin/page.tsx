import sql from '@/lib/db'

export default async function AdminPage() {
  const clients = await sql`SELECT * FROM client_profiles ORDER BY name ASC`

  return (
    <div style={{ padding: 40, fontFamily: 'system-ui, sans-serif' }}>
      <h1>Cactus Admin</h1>
      <h2>Clients ({clients.length})</h2>
      <ul>
        {clients.map((c: any) => (
          <li key={c.slug}>
            <a href={`/roadmaps/${c.slug}`}>{c.name}</a> — {c.email}
          </li>
        ))}
      </ul>
    </div>
  )
}
