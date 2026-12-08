'use client'

import { useState } from 'react'

type Metric  = { metric: string; description: string; target: string }
type Project = { title: string; promise: string }
type KeyDate = { label: string; title: string; date: string; big: boolean }
type Task    = { id: string; title: string; detail: string; owner: string; week: string; due: string; project: number; status: string }
type SocialWeek = { week: number; focus: string; posts: string[] }
type ReelIdea   = { hook: string; detail: string }

function emptyMetric():    Metric    { return { metric: '', description: '', target: '' } }
function emptyKeyDate():   KeyDate   { return { label: '', title: '', date: '', big: true } }
function emptyTask(proj: number): Task { return { id: `new-${Date.now()}-${Math.random()}`, title: '', detail: '', owner: 'Cactus', week: '', due: '', project: proj, status: 'pending' } }
function emptyWeek(n: number): SocialWeek { return { week: n, focus: '', posts: ['', '', ''] } }
function emptyReel(): ReelIdea { return { hook: '', detail: '' } }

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

  // Strategy
  const [nowItems,  setNowItems]  = useState<string[]>(d.now  || ['', '', ''])
  const [thenItems, setThenItems] = useState<string[]>(d.then || ['', '', ''])
  const [whyQuote,  setWhyQuote]  = useState(d.why?.quote   || '')
  const [whyBecause,setWhyBecause]= useState(d.why?.because || '')
  const [rhythm,    setRhythm]    = useState<string[]>(
    (d.rhythm || []).map((r: any) => r.focus || r.month || r).concat(['','','']).slice(0,3)
  )

  // Tasks (per project)
  const [tasksByProject, setTasksByProject] = useState<Task[][]>([
    (d._tasks?.filter((t: any) => +t.project === 1) || []).map((t: any) => ({ ...emptyTask(1), ...t })),
    (d._tasks?.filter((t: any) => +t.project === 2) || []).map((t: any) => ({ ...emptyTask(2), ...t })),
    (d._tasks?.filter((t: any) => +t.project === 3) || []).map((t: any) => ({ ...emptyTask(3), ...t })),
  ])
  function updateTask(proj: number, idx: number, field: keyof Task, val: string) {
    setTasksByProject(prev => prev.map((arr, pi) => pi !== proj ? arr : arr.map((t, ti) => ti !== idx ? t : { ...t, [field]: val })))
  }
  function addTask(proj: number) {
    setTasksByProject(prev => prev.map((arr, pi) => pi !== proj ? arr : [...arr, emptyTask(proj + 1)]))
  }
  function removeTask(proj: number, idx: number) {
    setTasksByProject(prev => prev.map((arr, pi) => pi !== proj ? arr : arr.filter((_, ti) => ti !== idx)))
  }

  // Social
  const [socialGoal,     setSocialGoal]     = useState(d.social?.strategy?.goal     || '')
  const [socialAudience, setSocialAudience] = useState(d.social?.strategy?.audience || '')
  const [socialVoice,    setSocialVoice]    = useState(d.social?.strategy?.voice    || '')
  const existingWeeks: SocialWeek[] = (d.social?.weeks || []).map((w: any) => ({
    week: w.week, focus: w.focus || '',
    posts: (w.posts || []).concat(['','','']).slice(0,3).map((p: any) => p.caption || p || ''),
  }))
  const [socialWeeks, setSocialWeeks] = useState<SocialWeek[]>(
    existingWeeks.length > 0 ? existingWeeks : [emptyWeek(1), emptyWeek(2), emptyWeek(3), emptyWeek(4)]
  )
  const [reels, setReels] = useState<ReelIdea[]>(
    (d.social?.reelBank || []).map((r: any) => ({ hook: r.hook || r, detail: r.detail || '' }))
  )

  // Note from Ben
  const [noteGreeting, setNoteGreeting] = useState(d.note?.greeting || '')
  const [noteBody,     setNoteBody]     = useState((d.note?.body || []).join('\n\n'))
  const [noteSignoff,  setNoteSignoff]  = useState(d.note?.signoff || '')

  // CSV upload
  const [csvUploading, setCsvUploading] = useState(false)
  const [csvResult,    setCsvResult]    = useState<{ tasks: number; metrics: number; socialWeeks: number; reels: number; keyDates: number } | null>(null)
  const [csvError,     setCsvError]     = useState('')

  async function uploadCSV(file: File) {
    setCsvUploading(true); setCsvResult(null); setCsvError('')
    const form = new FormData()
    form.append('file', file)
    form.append('slug', slug)
    const res  = await fetch('/api/admin/upload-csv', { method: 'POST', body: form })
    const json = await res.json()
    setCsvUploading(false)
    if (json.ok) { setCsvResult(json.imported); window.location.reload() }
    else setCsvError(json.error || 'Upload failed')
  }

  // Photo upload
  const [photoUploading, setPhotoUploading] = useState(false)
  const [photoPath,      setPhotoPath]      = useState<string>(d.hero?.photo || '')

  async function uploadPhoto(file: File) {
    setPhotoUploading(true)
    const form = new FormData()
    form.append('photo', file)
    form.append('slug', slug)
    const res  = await fetch('/api/admin/upload-photo', { method: 'POST', body: form })
    const json = await res.json()
    if (json.ok) setPhotoPath(json.path)
    setPhotoUploading(false)
  }

  // Save state
  const [saving,  setSaving]  = useState(false)
  const [saved,   setSaved]   = useState(false)
  const [error,   setError]   = useState('')

  async function save() {
    setSaving(true); setSaved(false); setError('')
    const allTasks = tasksByProject.flatMap((arr, pi) =>
      arr.filter(t => t.title.trim()).map(t => ({ ...t, project: pi + 1 }))
    )
    const payload = {
      slug,
      programme,
      client: { ...d.client, first: clientFirst },
      period: { ...d.period, start: periodStart, end: periodEnd },
      northStar,
      now:  nowItems.filter(Boolean),
      then: thenItems.filter(Boolean),
      why:  (whyQuote || whyBecause) ? { quote: whyQuote, because: whyBecause } : undefined,
      rhythm: rhythm.filter(Boolean).map((focus, i) => ({ month: `Month ${i + 1}`, focus })),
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
      _tasks: allTasks,
      social: {
        strategy: { goal: socialGoal, audience: socialAudience, voice: socialVoice },
        weeks: socialWeeks.filter(w => w.focus || w.posts.some(Boolean)).map(w => ({
          week: w.week, focus: w.focus,
          posts: w.posts.filter(Boolean).map(caption => ({ caption, type: 'post' as const })),
        })),
        reelBank: reels.filter(r => r.hook).map(r => ({ hook: r.hook, detail: r.detail })),
      },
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
      {/* CSV upload */}
      <Section title="Upload from CSV">
        <p style={{ color: '#6a7f71', fontSize: 13, marginBottom: 16, marginTop: -8 }}>
          Upload Ben's portal setup spreadsheet to populate the whole form at once. Existing data is preserved for anything not in the CSV.
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <label style={{ display: 'inline-block', background: '#183a2b', color: '#a2c202', padding: '12px 22px', borderRadius: 10, cursor: csvUploading ? 'wait' : 'pointer', fontSize: 14, fontWeight: 700, fontFamily: 'Archivo Black, sans-serif', textTransform: 'uppercase', letterSpacing: '0.04em', opacity: csvUploading ? 0.6 : 1 }}>
            {csvUploading ? 'Uploading…' : 'Upload setup CSV'}
            <input type="file" accept=".csv,text/csv" style={{ display: 'none' }} disabled={csvUploading}
              onChange={e => { const f = e.target.files?.[0]; if (f) uploadCSV(f) }} />
          </label>
          {csvResult && (
            <div style={{ background: '#eef6e2', border: '1.5px solid #b6dca0', borderRadius: 10, padding: '10px 16px', fontSize: 13, color: '#2a6016' }}>
              ✓ Imported — <b>{csvResult.tasks}</b> tasks · <b>{csvResult.metrics}</b> metrics · <b>{csvResult.socialWeeks}</b> social weeks · <b>{csvResult.reels}</b> reels · <b>{csvResult.keyDates}</b> key dates
            </div>
          )}
          {csvError && <p style={{ color: '#fb2480', fontSize: 13, margin: 0 }}>{csvError}</p>}
        </div>
      </Section>

      {/* Hero photo */}
      <Section title="Client photo">
        <p style={{ color: '#6a7f71', fontSize: 13, marginBottom: 16, marginTop: -8 }}>Shows in the green banner at the top of the client's portal. JPG or PNG, max 5MB.</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {photoPath && (
            <img src={`/img/${photoPath}`} alt="Client photo" style={{ width: 80, height: 80, borderRadius: 10, objectFit: 'cover', border: '2px solid #e8ebe4' }} />
          )}
          <div>
            <label style={{ display: 'inline-block', background: '#183a2b', color: '#a2c202', padding: '10px 20px', borderRadius: 8, cursor: photoUploading ? 'wait' : 'pointer', fontSize: 13, fontWeight: 700, fontFamily: 'Archivo Black, sans-serif', textTransform: 'uppercase', letterSpacing: '0.04em', opacity: photoUploading ? 0.6 : 1 }}>
              {photoUploading ? 'Uploading…' : photoPath ? 'Replace photo' : 'Upload photo'}
              <input type="file" accept="image/*" style={{ display: 'none' }} disabled={photoUploading}
                onChange={e => { const f = e.target.files?.[0]; if (f) uploadPhoto(f) }} />
            </label>
            {photoPath && <p style={{ fontSize: 12, color: '#93a296', marginTop: 8 }}>Saved: {photoPath}</p>}
          </div>
        </div>
      </Section>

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

      {/* Strategy */}
      <Section title="Strategy — Now & Then">
        <p style={{ color: '#6a7f71', fontSize: 13, marginBottom: 16, marginTop: -8 }}>Where the client is now vs where they're going. 3–5 bullets each.</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div>
            <p style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10, fontWeight: 700, color: '#93a296', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>Where they are now</p>
            {nowItems.map((item, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                <input style={{ ...inp, flex: 1 }} value={item} onChange={e => setNowItems(prev => prev.map((v, j) => j === i ? e.target.value : v))} placeholder={`Now bullet ${i + 1}`} />
                <button type="button" onClick={() => setNowItems(prev => prev.filter((_, j) => j !== i))} style={{ background: '#f4efe5', border: 'none', borderRadius: 8, padding: '0 10px', cursor: 'pointer', color: '#93a296' }}>×</button>
              </div>
            ))}
            <button type="button" onClick={() => setNowItems(prev => [...prev, ''])} style={{ background: '#f4efe5', border: '2px dashed #d8dbd4', borderRadius: 8, padding: '8px 14px', cursor: 'pointer', fontSize: 12, color: '#6a7f71', fontWeight: 600, width: '100%' }}>+ Add bullet</button>
          </div>
          <div>
            <p style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10, fontWeight: 700, color: '#93a296', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>Where they're going</p>
            {thenItems.map((item, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                <input style={{ ...inp, flex: 1 }} value={item} onChange={e => setThenItems(prev => prev.map((v, j) => j === i ? e.target.value : v))} placeholder={`Then bullet ${i + 1}`} />
                <button type="button" onClick={() => setThenItems(prev => prev.filter((_, j) => j !== i))} style={{ background: '#f4efe5', border: 'none', borderRadius: 8, padding: '0 10px', cursor: 'pointer', color: '#93a296' }}>×</button>
              </div>
            ))}
            <button type="button" onClick={() => setThenItems(prev => [...prev, ''])} style={{ background: '#f4efe5', border: '2px dashed #d8dbd4', borderRadius: 8, padding: '8px 14px', cursor: 'pointer', fontSize: 12, color: '#6a7f71', fontWeight: 600, width: '100%' }}>+ Add bullet</button>
          </div>
        </div>
      </Section>

      <Section title="Strategy — Why it matters">
        <Field label="Quote" hint="The big bold statement on the Roadmap page">
          <input style={inp} value={whyQuote} onChange={e => setWhyQuote(e.target.value)} placeholder="e.g. Without a strategy, you're just busy" />
        </Field>
        <Field label="Because…" hint="The paragraph that follows">
          <textarea style={{ ...inp, resize: 'vertical' }} rows={3} value={whyBecause} onChange={e => setWhyBecause(e.target.value)} placeholder="The reason this matters for this client specifically…" />
        </Field>
      </Section>

      <Section title="Strategy — Monthly rhythm">
        <p style={{ color: '#6a7f71', fontSize: 13, marginBottom: 16, marginTop: -8 }}>One focus per month for the 3-month programme.</p>
        {rhythm.map((focus, i) => (
          <Field key={i} label={`Month ${i + 1}`}>
            <input style={inp} value={focus} onChange={e => setRhythm(prev => prev.map((v, j) => j === i ? e.target.value : v))} placeholder={`e.g. Build the foundation`} />
          </Field>
        ))}
      </Section>

      {/* Tasks */}
      <Section title="Tasks">
        <p style={{ color: '#6a7f71', fontSize: 13, marginBottom: 20, marginTop: -8 }}>Add tasks per project. Set the week they appear and the due date.</p>
        {projects.map((p, pi) => p.title ? (
          <div key={pi} style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <span style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 12, background: ['#183a2b','#a2c202','#fff'][pi], color: ['#f4efe5','#183a2b','#183a2b'][pi], border: pi === 2 ? '2px solid #183a2b' : 'none', borderRadius: 6, padding: '3px 8px' }}>P{pi+1}</span>
              <b style={{ fontSize: 14 }}>{p.title}</b>
            </div>
            {tasksByProject[pi].length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: 8, marginBottom: 8 }}>
                {(['Title', 'Week start', 'Due date', 'Owner', '']).map(h => (
                  <span key={h} style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10, fontWeight: 700, color: '#93a296', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{h}</span>
                ))}
              </div>
            )}
            {tasksByProject[pi].map((t, ti) => (
              <div key={ti} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: 8, marginBottom: 8 }}>
                <input style={inp} value={t.title} onChange={e => updateTask(pi, ti, 'title', e.target.value)} placeholder="Task title" />
                <input style={inp} type="date" value={t.week} onChange={e => updateTask(pi, ti, 'week', e.target.value)} />
                <input style={inp} type="date" value={t.due} onChange={e => updateTask(pi, ti, 'due', e.target.value)} />
                <input style={inp} value={t.owner} onChange={e => updateTask(pi, ti, 'owner', e.target.value)} placeholder="Owner" />
                <button type="button" onClick={() => removeTask(pi, ti)} style={{ background: '#f4efe5', border: 'none', borderRadius: 8, padding: '0 10px', cursor: 'pointer', color: '#93a296', fontSize: 18 }}>×</button>
              </div>
            ))}
            <button type="button" onClick={() => addTask(pi)} style={{ background: '#f4efe5', border: '2px dashed #d8dbd4', borderRadius: 8, padding: '8px 14px', cursor: 'pointer', fontSize: 12, color: '#6a7f71', fontWeight: 600, width: '100%' }}>+ Add task to {p.title}</button>
          </div>
        ) : null)}
        {projects.every(p => !p.title) && <p style={{ color: '#93a296', fontSize: 13 }}>Add your projects above first.</p>}
      </Section>

      {/* Social */}
      <Section title="Social — Strategy">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
          <Field label="Goal">
            <input style={inp} value={socialGoal} onChange={e => setSocialGoal(e.target.value)} placeholder="e.g. Grow authority and attract leads" />
          </Field>
          <Field label="Audience">
            <input style={inp} value={socialAudience} onChange={e => setSocialAudience(e.target.value)} placeholder="e.g. Cleaning business owners" />
          </Field>
          <Field label="Voice">
            <input style={inp} value={socialVoice} onChange={e => setSocialVoice(e.target.value)} placeholder="e.g. Expert, warm, direct" />
          </Field>
        </div>
      </Section>

      <Section title="Social — Weekly content prompts">
        <p style={{ color: '#6a7f71', fontSize: 13, marginBottom: 16, marginTop: -8 }}>3 post ideas per week. The client sees these on the Social tab.</p>
        {socialWeeks.map((w, wi) => (
          <div key={wi} style={{ marginBottom: 20, paddingBottom: 20, borderBottom: wi < socialWeeks.length - 1 ? '1px solid #f0f0ec' : 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <span style={{ fontFamily: 'Archivo Black, sans-serif', background: '#183a2b', color: '#a2c202', fontSize: 11, padding: '3px 8px', borderRadius: 6 }}>Week {w.week}</span>
              <input style={{ ...inp, flex: 1 }} value={w.focus} onChange={e => setSocialWeeks(prev => prev.map((x, i) => i !== wi ? x : { ...x, focus: e.target.value }))} placeholder="Week theme / focus" />
              <button type="button" onClick={() => setSocialWeeks(prev => prev.filter((_, i) => i !== wi))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#93a296', fontSize: 16 }}>×</button>
            </div>
            {w.posts.map((post, pi) => (
              <div key={pi} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10, color: '#93a296', paddingTop: 10, minWidth: 48 }}>Post {pi + 1}</span>
                <textarea style={{ ...inp, flex: 1, resize: 'vertical' }} rows={2} value={post}
                  onChange={e => setSocialWeeks(prev => prev.map((x, i) => i !== wi ? x : { ...x, posts: x.posts.map((p, pj) => pj !== pi ? p : e.target.value) }))}
                  placeholder="Post idea or caption prompt…" />
              </div>
            ))}
          </div>
        ))}
        <button type="button" onClick={() => setSocialWeeks(prev => [...prev, emptyWeek(prev.length + 1)])}
          style={{ background: '#f4efe5', border: '2px dashed #d8dbd4', borderRadius: 10, padding: '10px 18px', cursor: 'pointer', fontSize: 13, color: '#6a7f71', fontWeight: 600, width: '100%' }}>
          + Add week
        </button>
      </Section>

      <Section title="Social — Reel ideas">
        <p style={{ color: '#6a7f71', fontSize: 13, marginBottom: 16, marginTop: -8 }}>Video/reel prompts for the client's content bank.</p>
        {reels.map((r, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 3fr auto', gap: 10, marginBottom: 10 }}>
            <input style={inp} value={r.hook} onChange={e => setReels(prev => prev.map((x, j) => j !== i ? x : { ...x, hook: e.target.value }))} placeholder="Hook / title" />
            <input style={inp} value={r.detail} onChange={e => setReels(prev => prev.map((x, j) => j !== i ? x : { ...x, detail: e.target.value }))} placeholder="What they talk about" />
            <button type="button" onClick={() => setReels(prev => prev.filter((_, j) => j !== i))} style={{ background: '#f4efe5', border: 'none', borderRadius: 8, padding: '0 12px', cursor: 'pointer', color: '#93a296', fontSize: 18 }}>×</button>
          </div>
        ))}
        <button type="button" onClick={() => setReels(prev => [...prev, emptyReel()])}
          style={{ background: '#f4efe5', border: '2px dashed #d8dbd4', borderRadius: 10, padding: '10px 18px', cursor: 'pointer', fontSize: 13, color: '#6a7f71', fontWeight: 600, width: '100%' }}>
          + Add reel idea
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
