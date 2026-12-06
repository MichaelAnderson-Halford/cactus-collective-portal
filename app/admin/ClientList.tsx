'use client'

import { useState } from 'react'

type Client = { slug: string; name: string; business: string; email: string; first?: string }

export default function ClientList({ clients }: { clients: Client[] }) {
  const [sending, setSending] = useState<string | null>(null)
  const [sent,    setSent]    = useState<Set<string>>(new Set())

  async function sendLink(c: Client) {
    setSending(c.slug)
    await fetch('/api/admin/send-portal-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: c.slug, email: c.email, firstName: c.first || c.name.split(' ')[0] }),
    })
    setSending(null)
    setSent(prev => new Set(Array.from(prev).concat(c.slug)))
    setTimeout(() => setSent(prev => { const s = new Set(Array.from(prev)); s.delete(c.slug); return s }), 4000)
  }

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {clients.map((c) => (
        <div key={c.slug}
          style={{ background: '#fff', borderRadius: 12, padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '2px solid #e8ebe4', flexWrap: 'wrap', gap: 12 }}
        >
          <div>
            <div style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 18, textTransform: 'uppercase' }}>{c.name}</div>
            <div style={{ color: '#6a7f71', fontSize: 14, marginTop: 2 }}>{c.business}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ color: '#93a296', fontSize: 13 }}>{c.email}</span>
            <button
              onClick={() => sendLink(c)}
              disabled={sending === c.slug}
              style={{
                background: sent.has(c.slug) ? '#eef6e2' : '#f4efe5',
                color: sent.has(c.slug) ? '#3a7d44' : '#183a2b',
                fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 999,
                border: `1.5px solid ${sent.has(c.slug) ? '#b6dca0' : '#d8dbd4'}`,
                cursor: sending === c.slug ? 'wait' : 'pointer',
              }}>
              {sent.has(c.slug) ? '✓ Sent' : sending === c.slug ? 'Sending…' : 'Send portal link'}
            </button>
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
  )
}
