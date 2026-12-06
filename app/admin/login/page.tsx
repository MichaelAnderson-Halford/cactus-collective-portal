'use client'

import { useState } from 'react'

export default function AdminLogin({ searchParams }: { searchParams: { error?: string } }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  const errors: Record<string, string> = {
    invalid: "That link isn't valid.",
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
    <div style={{
      minHeight: '100vh',
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
    }}>
      {/* Left — brand panel */}
      <div style={{
        background: '#183A2B',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 'clamp(40px,6vw,72px)',
      }}>
        <div>
          <span style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#a2c202' }}>Cactus</span>
          <span style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(244,239,229,0.6)', marginLeft: 6 }}>Collective</span>
        </div>

        <div>
          <p style={{
            fontFamily: 'IBM Plex Mono, monospace',
            fontSize: 10, fontWeight: 700,
            letterSpacing: '0.14em', textTransform: 'uppercase',
            color: '#a2c202', marginBottom: 18,
          }}>
            The Authority Advantage
          </p>
          <h1 style={{
            fontFamily: 'Archivo Black, sans-serif',
            fontSize: 'clamp(40px,5vw,66px)',
            lineHeight: 1.0, textTransform: 'uppercase',
            color: '#f4efe5', margin: '0 0 24px',
          }}>
            Your<br />client<br />portal<span style={{ color: '#a2c202' }}>.</span>
          </h1>
          <p style={{ color: 'rgba(244,239,229,0.5)', fontSize: 15, lineHeight: 1.7, maxWidth: 320, margin: 0 }}>
            Strategy, roadmaps and weekly check‑ins — everything your clients need to stay on track.
          </p>
        </div>

        <p style={{ color: 'rgba(244,239,229,0.25)', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace', margin: 0, letterSpacing: '0.06em' }}>
          © {new Date().getFullYear()} Cactus Collective
        </p>
      </div>

      {/* Right — login panel */}
      <div style={{
        background: '#f4efe5',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(40px,6vw,72px)',
      }}>
        <div style={{ width: '100%', maxWidth: 380 }}>
          <img src="/img/logo.png" alt="Cactus Collective" style={{ height: 56, width: 'auto', display: 'block', marginBottom: 40 }} />
          {sent ? (
            <>
              <div style={{
                width: 52, height: 52, background: '#a2c202', borderRadius: '50%',
                display: 'grid', placeItems: 'center', marginBottom: 24,
                fontFamily: 'Archivo Black, sans-serif', fontSize: 22, color: '#183a2b',
              }}>✓</div>
              <h2 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 24, margin: '0 0 12px', textTransform: 'uppercase', color: '#183a2b' }}>
                Check your email
              </h2>
              <p style={{ color: '#46614f', fontSize: 15, margin: 0, lineHeight: 1.6 }}>
                We&apos;ve sent a login link to <strong>{email}</strong>.<br />It expires in 15 minutes.
              </p>
            </>
          ) : (
            <>
              <p style={{ color: '#6a7f71', fontSize: 15, margin: '0 0 28px', lineHeight: 1.6 }}>
                Enter your email address and we&apos;ll send you a secure link to log in. No password needed.
              </p>

              {searchParams.error && (
                <div style={{ background: '#fff', border: '2px solid #fb2480', borderRadius: 10, padding: '12px 16px', marginBottom: 20 }}>
                  <p style={{ color: '#fb2480', fontSize: 13, margin: 0, fontWeight: 600 }}>
                    {errors[searchParams.error] || 'Something went wrong.'}
                  </p>
                </div>
              )}

              <form onSubmit={submit} style={{ display: 'grid', gap: 10 }}>
                <input
                  type="email"
                  placeholder="your@email.co.uk"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  autoFocus
                  required
                  style={{
                    width: '100%', padding: '14px 16px',
                    border: '2px solid #d8dbd4', borderRadius: 10, fontSize: 15,
                    boxSizing: 'border-box', outline: 'none', background: '#fff',
                    fontFamily: 'Instrument Sans, sans-serif', color: '#183a2b',
                  }}
                />
                <button type="submit" disabled={busy || !email}
                  style={{
                    width: '100%', background: '#183a2b', color: '#a2c202',
                    border: 'none', borderRadius: 10, padding: '15px 0',
                    fontSize: 14, fontWeight: 700, cursor: busy || !email ? 'not-allowed' : 'pointer',
                    opacity: busy || !email ? 0.5 : 1,
                    fontFamily: 'Archivo Black, sans-serif', textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                  }}>
                  {busy ? 'Sending…' : 'Send login link →'}
                </button>
              </form>

                  <p style={{ color: '#b0b8b2', fontSize: 11, marginTop: 18, textAlign: 'center', fontFamily: 'IBM Plex Mono, monospace', letterSpacing: '0.06em' }}>
                Cactus Collective team only
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
