'use client'

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#f4efe5', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, fontFamily: 'sans-serif' }}>
        <div style={{ background: '#fff', borderRadius: 16, padding: 40, maxWidth: 600, width: '100%' }}>
          <h1 style={{ fontSize: 22, margin: '0 0 12px', fontFamily: 'Archivo Black, sans-serif', textTransform: 'uppercase' }}>Portal error</h1>
          <p style={{ color: '#6a7f71', marginBottom: 20 }}>Send this to Michael or Ben:</p>
          <pre style={{ background: '#f4efe5', borderRadius: 8, padding: 16, fontSize: 12, overflow: 'auto', marginBottom: 20 }}>
            {error.message || String(error)}
          </pre>
          <button onClick={reset} style={{ background: '#183a2b', color: '#a2c202', border: 'none', borderRadius: 8, padding: '12px 20px', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
