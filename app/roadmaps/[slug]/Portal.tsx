'use client'

export default function Portal({ data, tasks, checkins, slug, isAdmin }: {
  data: any
  tasks: any[]
  checkins: any[]
  slug: string
  isAdmin: boolean
}) {
  const client = data?.client || {}
  const hero = data?.hero || {}

  return (
    <div style={{ padding: 40, maxWidth: 800, margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>
      <h1>{hero.title || `Welcome, ${client.first || client.name}`}</h1>
      <p>{client.business}</p>

      {tasks.length > 0 && (
        <div>
          <h2>Your Tasks</h2>
          <ul>
            {tasks.slice(0, 5).map((t: any) => (
              <li key={t.id}>{t.title}</li>
            ))}
          </ul>
        </div>
      )}

      <p style={{ color: '#888', marginTop: 40 }}>Portal rebuilding — full experience coming soon.</p>
    </div>
  )
}
