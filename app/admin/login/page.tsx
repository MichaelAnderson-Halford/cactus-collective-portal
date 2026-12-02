'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AdminLogin() {
  const [pass, setPass] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pass }),
    })
    const data = await res.json()
    if (data.ok) router.push('/admin')
    else { setError('Wrong passphrase.'); setBusy(false) }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#183A2B' }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: 40, width: 360, boxShadow: '0 20px 60px rgba(0,0,0,.3)' }}>
        <img src="/img/logo.png" alt="Cactus Collective" style={{ height: 48, marginBottom: 24 }} />
        <h1 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 24, margin: '0 0 8px', textTransform: 'uppercase' }}>Team Login</h1>
        <p style={{ color: '#6a7f71', fontSize: 14, margin: '0 0 24px' }}>Cactus Collective client portal admin</p>
        <form onSubmit={submit}>
          <input
            type="password"
            placeholder="Team passphrase"
            value={pass}
            onChange={e => setPass(e.target.value)}
            autoFocus
            style={{ width: '100%', padding: '12px 14px', border: '2px solid #e8ebe4', borderRadius: 8, fontSize: 15, boxSizing: 'border-box', marginBottom: 12, outline: 'none' }}
          />
          {error && <p style={{ color: '#fb2480', fontSize: 13, margin: '0 0 12px' }}>{error}</p>}
          <button type="submit" disabled={busy || !pass}
            style={{ width: '100%', background: '#183a2b', color: '#fff', border: 'none', borderRadius: 8, padding: '13px 0', fontSize: 15, fontWeight: 700, cursor: 'pointer', opacity: busy ? .6 : 1 }}>
            {busy ? 'Checking…' : 'Enter'}
          </button>
        </form>
      </div>
    </div>
  )
}
