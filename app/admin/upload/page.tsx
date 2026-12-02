'use client'

import { useState, useRef } from 'react'

export default function UploadPage() {
  const [log, setLog] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const jsonRef = useRef<HTMLInputElement>(null)
  const sqlRef = useRef<HTMLInputElement>(null)

  function addLog(msg: string) {
    setLog(l => [...l, msg])
  }

  async function uploadJSON() {
    const file = jsonRef.current?.files?.[0]
    if (!file) return addLog('❌ No JSON file selected')
    setBusy(true)
    addLog(`📄 Reading ${file.name}…`)
    const text = await file.text()
    let json: any
    try { json = JSON.parse(text) } catch { return addLog('❌ Invalid JSON') }

    // Extract slug from filename: sharon-thomas-roadmap-intake.json → sharon-thomas
    const slug = file.name.replace(/-roadmap-intake.*\.json$/, '').replace(/_.*$/, '')
    addLog(`📌 Client slug: ${slug}`)

    const res = await fetch('/api/admin/upload-json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, data: json }),
    })
    const result = await res.json()
    if (result.ok) addLog(`✅ Roadmap JSON loaded for ${slug}`)
    else addLog(`❌ Error: ${result.error}`)
    setBusy(false)
  }

  async function uploadSQL() {
    const file = sqlRef.current?.files?.[0]
    if (!file) return addLog('❌ No SQL file selected')
    setBusy(true)
    addLog(`📄 Reading ${file.name}…`)
    const sql = await file.text()

    const res = await fetch('/api/admin/upload-sql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql }),
    })
    const result = await res.json()
    if (result.ok) addLog(`✅ SQL executed — ${result.rows ?? ''} rows affected`)
    else addLog(`❌ Error: ${result.error}`)
    setBusy(false)
  }

  return (
    <div style={{ padding: 40, fontFamily: 'system-ui, sans-serif', maxWidth: 640 }}>
      <h1 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 32, marginBottom: 8 }}>
        Client Data Upload
      </h1>
      <p style={{ color: '#666', marginBottom: 40 }}>Load a client's roadmap JSON or tasks SQL directly into the database.</p>

      <section style={{ marginBottom: 32, padding: 24, border: '2px solid #e8ebe4', borderRadius: 12 }}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>1 · Roadmap JSON</h2>
        <p style={{ color: '#666', fontSize: 14 }}>File must be named <code>slug-roadmap-intake.json</code> (e.g. <code>sharon-thomas-roadmap-intake.json</code>)</p>
        <input ref={jsonRef} type="file" accept=".json" style={{ display: 'block', marginBottom: 12 }} />
        <button onClick={uploadJSON} disabled={busy} style={btnStyle}>Upload JSON</button>
      </section>

      <section style={{ marginBottom: 32, padding: 24, border: '2px solid #e8ebe4', borderRadius: 12 }}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>2 · Tasks SQL</h2>
        <p style={{ color: '#666', fontSize: 14 }}>Upload the generated <code>client_tasks</code> SQL file from Ben's artifact.</p>
        <input ref={sqlRef} type="file" accept=".sql" style={{ display: 'block', marginBottom: 12 }} />
        <button onClick={uploadSQL} disabled={busy} style={btnStyle}>Run SQL</button>
      </section>

      {log.length > 0 && (
        <div style={{ background: '#183a2b', color: '#a2c202', padding: 20, borderRadius: 12, fontFamily: 'monospace', fontSize: 13 }}>
          {log.map((l, i) => <div key={i}>{l}</div>)}
        </div>
      )}
    </div>
  )
}

const btnStyle: React.CSSProperties = {
  background: '#183a2b', color: '#fff', border: 'none',
  padding: '10px 20px', borderRadius: 8, cursor: 'pointer',
  fontFamily: 'system-ui, sans-serif', fontSize: 14, fontWeight: 600,
}
