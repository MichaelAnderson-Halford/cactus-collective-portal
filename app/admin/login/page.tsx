'use client'

import { useState } from 'react'

export default function AdminLogin({ searchParams }: { searchParams: { error?: string } }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  const errors: Record<string, string> = {
    invalid: 'That link isn't valid.',
    used: 'That link has already been used. Request a new one.',
    expired: 'That link has expired. Request a new one.',
    server: 'Something went wrong. Try again.',
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    await fetch('/api/admin/send-magic-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    setSent(true)
    setBusy(false)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#183A2B' }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: 40, width: 380, boxShadow: '0 20px 60px rgba(0,0,0,.3)' }}>
        <img src="/img/logo.png" alt="Cactus Collective" style={{ height: 52, marginBottom: 28 }} />

        {sent ? (
          <>
            <h1 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 22, margin: '0 0 12px', textTransform: 'uppercase' }}>Check your email</h1>
            <p style={{ color: '#46614f', fontSize: 15, margin: 0 }}>
              We've sent a login link to <strong>{email}</strong>. It expires in 15 minutes.
            </p>
          </>
        ) : (
          <>
            <h1 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 22, margin: '0 0 8px', textTransform: 'uppercase' }}>Team Login</h1>
            <p style={{ color: '#6a7f71', fontSize: 14, margin: '0 0 24px' }}>Enter your email and we'll send you a login link.</p>

            {searchParams.error && (
              <p style={{ color: '#fb2480', fontSize: 13, margin: '0 0 16px', background: '#fff0f5', padding: '10px 14px', borderRadius: 8 }}>
                {errors[searchParams.error] || 'Something went wrong.'}
              </p>
            )}

            <form onSubmit={submit}>
              <input
                type="email"
                placeholder="your@email.co.uk"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoFocus
                required
                style={{ width: '100%', padding: '12px 14px', border: '2px solid #e8ebe4', borderRadius: 8, fontSize: 15, boxSizing: 'border-box', marginBottom: 12, outline: 'none' }}
              />
              <button type="submit" disabled={busy || !email}
                style={{ width: '100%', background: '#a2c202', color: '#183a2b', border: 'none', borderRadius: 8, padding: '13px 0', fontSize: 15, fontWeight: 700, cursor: 'pointer', opacity: busy ? .6 : 1 }}>
                {busy ? 'Sending…' : 'Send login link →'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
