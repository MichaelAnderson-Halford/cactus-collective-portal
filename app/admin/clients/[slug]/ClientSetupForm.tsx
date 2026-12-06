'use client'

import { useState } from 'react'

type Metric = { metric: string; description: string; target: string }
type Project = { title: string; promise: string }
type KeyDate = { label: string; title: string; date: string; big: boolean }

function emptyMetric(): Metric { return { metric: '', description: '', target: '' } }
function emptyKeyDate(): KeyDate { return { label: '', title: '', date: '', big: true } }

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: '#fff', borderRadius: 16, padding: 'clamp(20px,3vw,32px)', marginBottom: 20, border: '1px solid #e8ebe4' }}>
      <h2 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 16, textTransform: 'uppercase', margin: '0 0 20px', color: '#183a2b', letterSpacing: '0.04em' }}>{title}</h2>
      {children}
    </div>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontFamily: 'IBM Plex Mono, monospace', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6a7f71', marginBottom: 6 }}>
        {label}
        {hint && <span style={{ fontWeight: 400, color: '#93a296', marginLeft: 6, textTransform: 'none', letterSpacing: 0 }}>{hint}</span>}
      </label>
      {children}
    </div>
  )
}

const inp: React.CSSProperties = {
  width: '100%', padding: '10px 12px', border: '2px solid #e8ebe4', borderRadius: 8,
  fontSize: 14, boxSizing: 'border-box', outline: 'none', fontFamily: 'Instrument Sans, sans-serif',
  background: '#fff', color: '#183a2b',
}

export default function ClientSetupForm({ slug, data }: { slug: string; data: any }) {
  const d = data || {}

  // Basics
  const [programme,  setProgramme]  = useState(d.programme  || '')
  const [clientFirst, setClientFirst] = useState(d.client?.first || '')
  const [periodStart, setPeriodStart] = useState(d.period?.start || '')
  const [periodEnd,   setPeriodEnd]   = useState(d.period?.end   || '')
  const [northStar,  setNorthStar]  = useState(d.northStar  || '')

  // Metrics
  const existingMetrics: Metric[] = (d.dashboard?.metrics || []).map((m: any) => ({
    metric: m.metric || '', description: m.description || '', target: String(m.target || ''),
  }))
  const [big3,   setBig3]   = useState<Metric[]>([
    existingMetrics[0] || emptyMetric(),
    existingMetrics[1] || emptyMetric(),
    existingMetrics[2] || emptyMetric(),
  ])
  const [others, setOthers] = useState<Metric[]>(existingMetrics.slice(3))

  function updateBig3(i: number, field: keyof Metric, val: string) {
    setBig3(prev => prev.map((m, j) => j === i ? { ...m, [field]: val } : m))
  }
  function updateOther(i: number, field: keyof Metric, val: string) {
    setOthers(prev => prev.map((m, j) => j === i ? { ...m, [field]: val } : m))
  }

  // Projects
  const existingProjects: Project[] = (d.projects || []).map((p: any) => ({
    title: p.title || '', promise: p.promise || '',
  }))
  const [projects, setProjects] = useState<Project[]>(
    [existingProjects[0] || { title:'',promise:'' }, existingProjects[1] || { title:'',promise:'' }, existingProjects[2] || { title:'',promise:'' }]
  )
  function updateProject(i: number, field: keyof Project, val: string) {
    setProjects(prev => prev.map((p, j) => j === i ? { ...p, [field]: val } : p))
  }

  // Key dates
  const [keyDates, setKeyDates] = useState<KeyDate[]>(
    (d.keyDates || []).map((kd: any) => ({ label: kd.label||'', title: kd.title||'', date: kd.date||'', big: kd.big ?? true }))
  )
  function updateKeyDate(i: number, field: keyof KeyDate, val: any) {
    setKeyDates(prev => prev.map((kd, j) => j === i ? { ...kd, [field]: val } : kd))
  }

  // Note from Ben
  const [noteGreeting, setNoteGreeting] = useState(d.note?.greeting || '')
  const [noteBody,     setNoteBody]     = useState((d.note?.body || []).join('\n\n'))
  const [noteSignoff,  setNoteSignoff]  = useState(d.note?.signoff || '')

  // Save state
  const [saving,  setSaving]  = useState(false)
  const [saved,   setSaved]   = useState(false)
  const [error,   setError]   = useState('')

  async function save() {
    setSaving(true); setSaved(false); setError('')
    const payload = {
      slug,
      programme,
      client: { ...d.client, first: clientFirst },
      period: { ...d.period, start: periodStart, end: periodEnd },
      northStar,
      dashboard: {
        ...(d.dashboard || {}),
        metrics: [
          ...big3.filter(m => m.metric),
          ...others.filter(m => m.metric),
        ].map(m => ({ metric: m.metric, description: m.description, target: m.target ? Number(m.target) : undefined })),
      },
      projects: projects.filter(p => p.title).map((p, i) => ({
        ...(d.projects?.[i] || {}), title: p.title, promise: p.promise,
      })),
      keyDates: keyDates.filter(kd => kd.date || kd.label),
      note: {
        ...(d.note || {}),
        greeting: noteGreeting,
        body: noteBody.split('\n\n').map((s: string) => s.trim()).filter(Boolean),
        signoff: noteSignoff,
      },
    }
    const res = await fetch('/api/admin/client-setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const json = await res.json()
    setSaving(false)
    if (json.ok) setSaved(true)
    else setError(json.error || 'Something went wrong')
  }

  const metricRowStyle: React.CSSProperties = {
    display: 'grid', gridTemplateColumns: '2fr 2fr 1fr', gap: 10, marginBottom: 12,
  }

  return (
    <div>
      {/* Basics */}
      <Section title="Programme basics">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <Field label="Programme name">
            <input style={inp} value={programme} onChange={e => setProgramme(e.target.value)} placeholder="The Authority Advantage" />
          </Field>
          <Field label="Client first name">
            <input style={inp} value={clientFirst} onChange={e => setClientFirst(e.target.value)} placeholder="Sharon" />
          </Field>
          <Field label="Start date">
            <input style={inp} type="date" value={periodStart} onChange={e => setPeriodStart(e.target.value)} />
          </Field>
          <Field label="End date">
            <input style={inp} type="date" value={periodEnd} onChange={e => setPeriodEnd(e.target.value)} />
          </Field>
        </div>
        <Field label="North star" hint="The one goal that defines success">
          <textarea style={{ ...inp, resize: 'vertical' }} rows={2} value={northStar} onChange={e => setNorthStar(e.target.value)}
            placeholder="e.g. Fill Foundations cohort 2 and welcome five VIP clients by end of March" />
        </Field>
      </Section>

      {/* Big 3 metrics */}
      <Section title="Big 3 metrics">
        <p style={{ color: '#6a7f71', fontSize: 13, marginBottom: 16, marginTop: -8 }}>
          The three headline numbers shown largest in the dashboard. Ben tracks these every week.
        </p>
        <div style={{ ...metricRowStyle, marginBottom: 8 }}>
          <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10, fontWeight: 700, color: '#93a296', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Metric name</span>
          <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10, fontWeight: 700, color: '#93a296', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Description</span>
          <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10, fontWeight: 700, color: '#93a296', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Target</span>
        </div>
        {big3.map((m, i) => (
          <div key={i} style={metricRowStyle}>
            <input style={{ ...inp, borderColor: '#183a2b', borderWidth: 2 }} value={m.metric} onChange={e => updateBig3(i, 'metric', e.target.value)} placeholder={`Big metric ${i + 1}`} />
            <input style={inp} value={m.description} onChange={e => updateBig3(i, 'description', e.target.value)} placeholder="Short description" />
            <input style={inp} type="number" value={m.target} onChange={e => updateBig3(i, 'target', e.target.value)} placeholder="0" />
          </div>
        ))}
      </Section>

      {/* Other metrics */}
      <Section title="Other metrics">
        <p style={{ color: '#6a7f71', fontSize: 13, marginBottom: 16, marginTop: -8 }}>
          Shown smaller with progress rings. Add as many as needed.
        </p>
        {others.length > 0 && (
          <div style={{ ...metricRowStyle, marginBottom: 8 }}>
            <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10, fontWeight: 700, color: '#93a296', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Metric name</span>
            <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10, fontWeight: 700, color: '#93a296', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Description</span>
            <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10, fontWeight: 700, color: '#93a296', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Target</span>
          </div>
        )}
        {others.map((m, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr auto', gap: 10, marginBottom: 10 }}>
            <input style={inp} value={m.metric} onChange={e => updateOther(i, 'metric', e.target.value)} placeholder="Metric name" />
            <input style={inp} value={m.description} onChange={e => updateOther(i, 'description', e.target.value)} placeholder="Short description" />
            <input style={inp} type="number" value={m.target} onChange={e => updateOther(i, 'target', e.target.value)} placeholder="0" />
            <button type="button" onClick={() => setOthers(prev => prev.filter((_, j) => j !== i))}
              style={{ background: 'var(--f10,#f4efe5)', border: 'none', borderRadius: 8, padding: '0 12px', cursor: 'pointer', color: '#93a296', fontSize: 18 }}>×</button>
          </div>
        ))}
        <button type="button" onClick={() => setOthers(prev => [...prev, emptyMetric()])}
          style={{ background: '#f4efe5', border: '2px dashed #d8dbd4', borderRadius: 10, padding: '10px 18px', cursor: 'pointer', fontSize: 13, color: '#6a7f71', fontWeight: 600, width: '100%' }}>
          + Add metric
        </button>
      </Section>

      {/* Projects */}
      <Section title="Projects">
        <p style={{ color: '#6a7f71', fontSize: 13, marginBottom: 16, marginTop: -8 }}>Up to 3 projects. Each gets its own column in Tasks.</p>
        {projects.map((p, i) => (
          <div key={i} style={{ marginBottom: 16, paddingBottom: 16, borderBottom: i < 2 ? '1px solid #f0f0ec' : 'none' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 12, background: ['#183a2b','#a2c202','#fff'][i], color: ['#f4efe5','#183a2b','#183a2b'][i], border: i === 2 ? '2px solid #183a2b' : 'none', borderRadius: 6, padding: '3px 8px' }}>P{i+1}</span>
              <input style={{ ...inp, fontWeight: 700 }} value={p.title} onChange={e => updateProject(i, 'title', e.target.value)} placeholder={`Project ${i+1} name`} />
            </div>
            <input style={{ ...inp, color: '#6a7f71' }} value={p.promise} onChange={e => updateProject(i, 'promise', e.target.value)} placeholder="One line — what this project delivers" />
          </div>
        ))}
      </Section>

      {/* Key dates */}
      <Section title="Key dates">
        <p style={{ color: '#6a7f71', fontSize: 13, marginBottom: 16, marginTop: -8 }}>Important moments in the programme. Tick "Key" to show on the Roadmap page.</p>
        {keyDates.map((kd, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: 'auto 1fr 1fr auto auto', gap: 10, marginBottom: 10, alignItems: 'center' }}>
            <input style={{ ...inp, width: 100 }} value={kd.date} type="date" onChange={e => updateKeyDate(i, 'date', e.target.value)} />
            <input style={inp} value={kd.label} onChange={e => updateKeyDate(i, 'label', e.target.value)} placeholder="Label (e.g. Launch)" />
            <input style={inp} value={kd.title} onChange={e => updateKeyDate(i, 'title', e.target.value)} placeholder="Why it matters" />
            <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#6a7f71', whiteSpace: 'nowrap', cursor: 'pointer' }}>
              <input type="checkbox" checked={kd.big} onChange={e => updateKeyDate(i, 'big', e.target.checked)} />
              Key
            </label>
            <button type="button" onClick={() => setKeyDates(prev => prev.filter((_, j) => j !== i))}
              style={{ background: '#f4efe5', border: 'none', borderRadius: 8, padding: '8px 12px', cursor: 'pointer', color: '#93a296', fontSize: 18 }}>×</button>
          </div>
        ))}
        <button type="button" onClick={() => setKeyDates(prev => [...prev, emptyKeyDate()])}
          style={{ background: '#f4efe5', border: '2px dashed #d8dbd4', borderRadius: 10, padding: '10px 18px', cursor: 'pointer', fontSize: 13, color: '#6a7f71', fontWeight: 600, width: '100%' }}>
          + Add date
        </button>
      </Section>

      {/* Message from Ben */}
      <Section title="Message from Ben">
        <Field label="Greeting" hint="e.g. Hi Sharon,">
          <input style={inp} value={noteGreeting} onChange={e => setNoteGreeting(e.target.value)} placeholder="Hi Sharon," />
        </Field>
        <Field label="Body" hint="Separate paragraphs with a blank line">
          <textarea style={{ ...inp, resize: 'vertical' }} rows={6} value={noteBody} onChange={e => setNoteBody(e.target.value)}
            placeholder="Write Ben's message here. Separate paragraphs with a blank line." />
        </Field>
        <Field label="Sign-off">
          <input style={inp} value={noteSignoff} onChange={e => setNoteSignoff(e.target.value)} placeholder="Ben x" />
        </Field>
      </Section>

      {/* Save */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, paddingBottom: 48 }}>
        <button type="button" onClick={save} disabled={saving}
          style={{ background: '#183a2b', color: '#a2c202', border: 'none', borderRadius: 10, padding: '14px 28px', fontSize: 15, fontWeight: 700, cursor: saving ? 'wait' : 'pointer', fontFamily: 'Archivo Black, sans-serif', textTransform: 'uppercase', letterSpacing: '0.04em', opacity: saving ? 0.7 : 1 }}>
          {saving ? 'Saving…' : 'Save changes →'}
        </button>
        <a href={`/roadmaps/${slug}`} target="_blank" style={{ fontSize: 13, color: '#6a7f71', textDecoration: 'none' }}>
          Preview portal ↗
        </a>
        {saved  && <span style={{ color: '#3a7d44', fontSize: 13, fontWeight: 600 }}>✓ Saved</span>}
        {error  && <span style={{ color: '#fb2480', fontSize: 13 }}>{error}</span>}
      </div>
    </div>
  )
}
