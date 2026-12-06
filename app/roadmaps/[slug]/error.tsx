'use client'

export default function PortalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f4efe5', padding: 24 }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: 40, maxWidth: 600, width: '100%', boxShadow: '0 8px 32px rgba(0,0,0,.08)' }}>
        <img src="/img/logo.png" alt="Cactus Collective" style={{ height: 44, marginBottom: 24 }} />
        <h1 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 22, margin: '0 0 12px', textTransform: 'uppercase' }}>
          Something went wrong
        </h1>
        <p style={{ color: '#6a7f71', marginBottom: 20 }}>The portal hit an error. Send this to Michael or Ben:</p>
        <pre style={{ background: '#f4efe5', borderRadius: 8, padding: 16, fontSize: 12, overflow: 'auto', marginBottom: 20, color: '#183a2b' }}>
          {error.message || String(error)}
          {error.stack ? '\n\n' + error.stack : ''}
        </pre>
        <button onClick={reset} style={{ background: '#183a2b', color: '#a2c202', border: 'none', borderRadius: 8, padding: '12px 20px', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
          Try again
        </button>
      </div>
    </div>
  )
}
