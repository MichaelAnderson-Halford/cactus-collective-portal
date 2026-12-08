'use client'

import { useState, useEffect } from 'react'
import { toggleTaskStatus, submitWeeklyCheckin } from '@/lib/actions/portal'
import SocialTab from './SocialTab'

type Task = {
  id: string; client_slug: string; project: number; owner: string; type: string
  title: string; detail: string; week: string; due: string; milestone: string; status: string
}
type Checkin = {
  id: string; week_start: string; rating: number; wins: string; challenges: string; numbers: Record<string,number>
}

function pad(n: number) { return String(n).padStart(2, '0') }

function ordinal(n: number) {
  if (n >= 11 && n <= 13) return `${n}th`
  const s = ['th','st','nd','rd']; return `${n}${s[n % 4] || 'th'}`
}
function fmtDateFull(ds: string) {
  const dt = new Date(ds + 'T12:00:00')
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December']
  return `${ordinal(dt.getDate())} ${months[dt.getMonth()]} ${dt.getFullYear()}`
}

const QUARTER_WORDS = ['','One','Two','Three','Four']

function ProjectIcon({ i }: { i: number }) {
  const cls = i === 1 ? 'k k2' : i === 2 ? 'k k3' : 'k'
  return <span className={cls}>{pad(i + 1)}</span>
}

function Ring({ pct, size = 160, stroke = 14, label = 'complete' }: { pct: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ * (1 - pct / 100)
  return (
    <div className="ringw" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--f10)" strokeWidth={stroke} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--lime)" strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset} />
      </svg>
      <div className="rv">
        <b>{pct}%</b>
        <span>{label}</span>
      </div>
    </div>
  )
}

// SHTC – standard copy, same for every client (replaces "How you get clients")
const SHTC = [
  { stage: 'Seen',    question: 'Do they notice me?',     meaning: 'The right audience can find you, and your brand reflects your expertise.',                            builds: 'Visibility Planner and Brand Guide' },
  { stage: 'Heard',   question: 'Do they understand me?', meaning: 'Your audience knows what you stand for, what you do and why your view matters.',                       builds: 'Messaging Playbook and Offer Upgrade' },
  { stage: 'Trusted', question: 'Do they believe me?',    meaning: 'Your audience has credible reasons to believe in your expertise.',                                     builds: 'Expert in Action Interview and Signature Story' },
  { stage: 'Chosen',  question: 'Is saying yes easy?',    meaning: 'Your offer, your pricing and the way clients buy from you make the decision simple.',                   builds: 'Shaped through your offer and your 90 Day Business Roadmap' },
]

// HOW ARE YOU FLYING — matches the artifact design
const FEELINGS = [
  { id: 'first',    label: 'First Class',      desc: "Everything's clicking. I feel confident, energised and clear. Business is moving and I can see real momentum building." },
  { id: 'business', label: 'Business Class',   desc: "Things are going well. There's plenty happening and some challenges, but I'm managing well and moving in the right direction." },
  { id: 'economy',  label: 'Economy',          desc: "I'm making progress but it's feeling harder than I'd like. A bit tired and unsure in places — I could do with some support." },
  { id: 'runway',   label: 'On the Runway',    desc: "I'm finding things tough right now. I feel stuck or overwhelmed and I'm not sure where to focus next. I need help." },
]
const FEELING_RATING: Record<string,number> = { first: 5, business: 4, economy: 2, runway: 1 }

export default function Portal({ data, tasks, checkins, slug, socialTicks, isAdmin }: {
  data: any; tasks: Task[]; checkins: Checkin[]; slug: string
  socialTicks?: { item_type: 'post' | 'reel'; item_id: string; done: boolean }[]
  isAdmin?: boolean
}) {
  const [tab,          setTab]          = useState('home')
  const [taskList,     setTaskList]     = useState<Task[]>(tasks)
  const [weekFilter,   setWeekFilter]   = useState('this')
  const [monthSel,     setMonthSel]     = useState(0)
  const [projectSel,   setProjectSel]   = useState(0)
  const [formulaSel,   setFormulaSel]   = useState(0)   // kept for compatibility
  const [shtcSel,      setShtcSel]      = useState(0)   // new: SHTC interactive
  const [nowThen,      setNowThen]      = useState<'now'|'then'>('now') // new: now/then toggle
  // Submit form state
  const [howsWeek,     setHowsWeek]     = useState('')
  const [personalWins, setPersonalWins] = useState('')
  const [businessWins, setBusinessWins] = useState('')
  const [challenges,   setChallenges]   = useState('')
  const [howFeeling,   setHowFeeling]   = useState('')
  const [numbers,      setNumbers]      = useState<Record<string,number>>({})
  const [anythingElse, setAnythingElse] = useState('')
  const [submitting,   setSubmitting]   = useState(false)
  const [submitted,    setSubmitted]    = useState(false)
  // Dashboard expand state
  const [expandedReports, setExpandedReports] = useState<Set<string>>(new Set())
  const [expandedMetrics, setExpandedMetrics] = useState<Set<string>>(new Set())
  // Admin task editing
  const [editingTask,  setEditingTask]  = useState<string|null>(null)
  const [editFields,   setEditFields]   = useState<Partial<Task>>({})

  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const d        = data || {}
  const rhythm   = d.rhythm     || []
  const projects = d.projects   || []
  const cadence  = d.cadence    || []
  const keyDates = d.keyDates   || []
  const kpiNums  = d.numbers    || []
  const dashM    = d.dashboard?.metrics || []

  const weekStart = new Date(now)
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7))
  const weekStartStr = weekStart.toISOString().slice(0, 10)
  const weekEnd = new Date(weekStart); weekEnd.setDate(weekEnd.getDate() + 6)
  const weekEndStr = weekEnd.toISOString().slice(0, 10)

  const thisWeekTasks = taskList.filter(t => t.week && t.week >= weekStartStr && t.week <= weekEndStr)
  const done = taskList.filter(t => t.status === 'done').length
  const pct  = taskList.length ? Math.round((done / taskList.length) * 100) : 0

  function daysUntil(dateStr: string) {
    const target = new Date(dateStr + 'T12:00:00')
    const today  = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    return Math.ceil((target.getTime() - today.getTime()) / 86400000)
  }

  const planStart = d.period?.start ? new Date(d.period.start + 'T00:00:00') : null
  const curMonthIdx = planStart
    ? Math.max(0, Math.min(rhythm.length - 1,
        (now.getFullYear() - planStart.getFullYear()) * 12 + now.getMonth() - planStart.getMonth()))
    : 0

  // Date range with ordinals
  const periodLabel = (d.period?.start && d.period?.end)
    ? `${fmtDateFull(d.period.start)} – ${fmtDateFull(d.period.end)}`
    : d.period?.label || ''

  // Quarter badge
  const quarterBadge = (() => {
    if (!d.period?.end) return d.meta?.[0] || ''
    const dt = new Date(d.period.end + 'T12:00:00')
    const q  = Math.ceil((dt.getMonth() + 1) / 3)
    return `Quarter ${QUARTER_WORDS[q]} ${dt.getFullYear()}`
  })()

  // Days remaining
  const daysRemaining = (() => {
    if (!d.period?.end) return null
    const end = new Date(d.period.end + 'T23:59:59')
    return Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 86400000))
  })()

  // Window status (extended with Missed)
  const { windowOpen, windowStatus, nextSun } = (() => {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London', weekday: 'short',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now)
    const p  = Object.fromEntries(parts.map(x => [x.type, x.value]))
    const wd = p.weekday, h = +p.hour
    const open = (wd === 'Sun' && h >= 10) || (wd === 'Mon' && h < 13)
    const nextSunDate = new Date(now)
    while (nextSunDate.getDay() !== 0) nextSunDate.setDate(nextSunDate.getDate() + 1)
    const nextSunStr = nextSunDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
    const thisWeekCheckin = checkins.find(c => c.week_start >= weekStartStr && c.week_start <= weekEndStr)
    let status: 'due'|'complete'|'missed'|'closed'
    if (thisWeekCheckin)              status = 'complete'
    else if (open)                    status = 'due'
    else if (wd === 'Sun' && h < 10)  status = 'closed'
    else                              status = 'missed'
    return { windowOpen: open, windowStatus: status, nextSun: nextSunStr }
  })()
  const thisWeekCheckin = checkins.find(c => c.week_start >= weekStartStr && c.week_start <= weekEndStr)

  async function tick(taskId: string, current: string) {
    const next = current === 'done' ? 'pending' : 'done'
    setTaskList(prev => prev.map(t => t.id === taskId ? { ...t, status: next } : t))
    await toggleTaskStatus(slug, taskId, next)
  }

  async function handleSubmit() {
    if (!howFeeling) return
    setSubmitting(true)
    const wins = [howsWeek && `How was your week:\n${howsWeek}`, personalWins && `Personal wins:\n${personalWins}`, businessWins && `Business wins:\n${businessWins}`].filter(Boolean).join('\n\n')
    const challengesText = challenges + (anythingElse ? `\n\nAnything else:\n${anythingElse}` : '')
    await submitWeeklyCheckin(slug, weekStartStr, { rating: FEELING_RATING[howFeeling] || 3, wins, challenges: challengesText, numbers })
    setSubmitting(false)
    setSubmitted(true)
  }

  const heroPhoto  = d.hero?.photo  ? `/img/${d.hero.photo}`  : null
  const heroCutout = d.hero?.cutout ? `/img/${d.hero.cutout}` : null

  // Tab rename: Weekly→Submit, Progress→Dashboard
  const tabs = [
    { id: 'home',      label: 'Home',      icon: '⌂' },
    { id: 'roadmap',   label: 'Roadmap',   icon: '→' },
    { id: 'tasks',     label: 'Tasks',     icon: '✓' },
    { id: 'social',    label: 'Social',    icon: '◎' },
    { id: 'submit',    label: 'Submit',    icon: '⬡' },
    { id: 'dashboard', label: 'Dashboard', icon: '◔' },
  ]

  function stageClass(s: string) {
    const map: Record<string, string> = { Seen: 's-seen', Heard: 's-heard', Trusted: 's-trusted', Chosen: 's-chosen' }
    return `stage ${map[s] || 's-seen'}`
  }

  const bigMetrics   = dashM.slice(0, 3)
  const otherMetrics = dashM.slice(3)
  const latestCheckin = checkins[0]

  return (
    <>
      <header className="nav">
        {/* Logo bigger per brief */}
        <img src="/img/logo.png" alt="Cactus Creative" height={52} />
        <nav className="links" aria-label="Portal sections">
          {tabs.map(t => (
            <a key={t.id} href="#" className={tab === t.id ? 'on' : ''} onClick={e => { e.preventDefault(); setTab(t.id) }}>
              {t.label}
            </a>
          ))}
        </nav>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {isAdmin && (
            <a href="/admin" className="who admin" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
              ← Admin
            </a>
          )}
          <span className="who">{d.client?.name}</span>
        </div>
      </header>

      <nav className="tabbar" aria-label="Sections">
        {tabs.map(t => (
          <a key={t.id} href="#" className={tab === t.id ? 'on' : ''} onClick={e => { e.preventDefault(); setTab(t.id) }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/></svg>
            {t.label}
          </a>
        ))}
      </nav>

      {/* ─── HOME ─── */}
      <div className={`view ${tab === 'home' ? 'on' : ''}`}>
        {/* Green section: date range, quarter, days remaining, weekly review banner */}
        <div className="band forest">
          <div className="wrap">
            <div className="hero">
              <div>
                <p className="lab" style={{ color: 'var(--lime)', marginBottom: 18 }}>{d.programme}</p>
                <h1 id="h-title">{d.hero?.title || `${d.client?.first}, let's get to work`}<span className="dot">.</span></h1>
                <div id="h-badge" className="badge">Your 90 day roadmap<span className="dot">.</span></div>
                {/* Removed: overview sentence (northStar from green section) per brief */}
                {/* Date range (ordinal), quarter badge, days remaining */}
                <div id="h-range" className="pills">
                  {periodLabel && <span className="pill">{periodLabel}</span>}
                  {quarterBadge && <span className="pill on">{quarterBadge}</span>}
                  {daysRemaining !== null && <span className="pill on">{daysRemaining} days remaining</span>}
                </div>
                {/* Weekly review banner — moved into green section, white bg/green text */}
                <div style={{
                  background: '#fff', borderRadius: 14, padding: '14px 18px', marginTop: 16,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
                  maxWidth: 520,
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: '0 0 5px', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--forest)', fontWeight: 700 }}>
                      YOUR NEXT WEEKLY REVIEW
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {windowStatus === 'complete' && <span style={{ background: 'var(--lime)', color: 'var(--forest)', borderRadius: 999, padding: '3px 10px', fontSize: 11, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase' }}>Complete ✓</span>}
                      {windowStatus === 'due'      && <span style={{ background: '#a2c202', color: '#183a2b', borderRadius: 999, padding: '3px 10px', fontSize: 11, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase' }}>Due now</span>}
                      {windowStatus === 'missed'   && <span style={{ background: 'var(--pink)', color: '#fff', borderRadius: 999, padding: '3px 10px', fontSize: 11, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase' }}>Missed</span>}
                      {windowStatus === 'closed'   && <span style={{ background: 'rgba(251,36,128,0.15)', color: 'var(--pink)', borderRadius: 999, padding: '3px 10px', fontSize: 11, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase' }}>Closed</span>}
                      <span style={{ fontSize: 13, color: 'var(--f65)' }}>
                        {windowStatus === 'complete' && 'Submitted — well done.'}
                        {windowStatus === 'due'      && 'Open until Monday 1pm UK time'}
                        {windowStatus === 'missed'   && `Opens again Sunday ${nextSun}, 10am`}
                        {windowStatus === 'closed'   && `Opens Sunday ${nextSun}, 10am`}
                      </span>
                    </div>
                  </div>
                  <button className="btn" style={{ background: 'var(--forest)', color: 'var(--lime)', fontSize: 13, padding: '9px 16px', whiteSpace: 'nowrap' }}
                    onClick={() => setTab('submit')}>Update →</button>
                </div>
              </div>
              {/* Hero graphic — show whole image, width-controlled so full image visible */}
              {heroPhoto && (
                <div style={{ flexShrink: 0, alignSelf: 'flex-start', width: 'clamp(220px,26vw,340px)' }}>
                  <img
                    id="h-photo"
                    src={heroPhoto}
                    alt={d.hero?.photoAlt || d.client?.name || ''}
                    style={{ width: '100%', height: 'auto', borderRadius: 16, display: 'block' }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="page">
          {/* Message from Ben — moved here from Roadmap, same design */}
          {d.note && (
            <div className="letter" style={{ maxWidth: 760, margin: '0 auto' }}>
              <p>{d.note.greeting}</p>
              {d.note.body?.map((para: string, i: number) => <p key={i} style={{ color: 'var(--f80)' }}>{para}</p>)}
              <div style={{ borderTop: '1px solid var(--f10)', paddingTop: 20, marginTop: 8 }}>
                <div className="sig">{d.note.signoff}</div>
                <div className="who muted">{d.note.role}</div>
              </div>
            </div>
          )}
          {/* North Star + Your Three Numbers — two-column when metrics exist */}
          <div style={{ display: 'grid', gridTemplateColumns: bigMetrics.length > 0 ? 'minmax(0,7fr) minmax(0,5fr)' : '1fr', gap: 'clamp(18px,3vw,36px)', alignItems: 'start' }}>
            {d.northStar && (
              <div className="sfocus" style={{ marginTop: 0 }}>
                <p className="lab">North star</p>
                <p className="big">{d.northStar}<span className="dot">.</span></p>
              </div>
            )}
            {bigMetrics.length > 0 && (
              <div>
                <p className="lab" style={{ marginBottom: 16, fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--f65)' }}>YOUR THREE NUMBERS</p>
                <div style={{ display: 'grid', gap: 12 }}>
                  {bigMetrics.map((m: any, i: number) => {
                    const latest = latestCheckin?.numbers?.[m.metric] ?? null
                    const tgt = m.target ? Number(m.target) : null
                    const pctDone = (tgt && latest !== null) ? Math.min(100, Math.round((latest / tgt) * 100)) : null
                    return (
                      <div key={i} style={{ background: '#fff', borderRadius: 20, padding: 'clamp(18px,2.4vw,26px)' }}>
                        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--f65)', marginBottom: 6 }}>{m.metric}</p>
                        <strong style={{ display: 'block', fontFamily: 'var(--font-heading)', fontSize: 'clamp(36px,4vw,52px)', lineHeight: 1, color: 'var(--lime)' }}>
                          {latest !== null ? latest.toLocaleString() : '—'}
                        </strong>
                        {m.description && <p style={{ fontSize: 14, color: 'var(--f65)', margin: '6px 0 0', lineHeight: 1.4 }}>{m.description}</p>}
                        {tgt && (
                          <div style={{ marginTop: 10 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--f65)', marginBottom: 5 }}>
                              <span>Target: {tgt.toLocaleString()}</span>
                              {pctDone !== null && <span>{pctDone}%</span>}
                            </div>
                            <div className="bar"><span style={{ width: `${pctDone ?? 0}%` }} /></div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── ROADMAP ─── */}
      <div className={`view ${tab === 'roadmap' ? 'on' : ''}`}>
        <div className="page" style={{ display: 'grid', gap: 'clamp(32px,4vw,56px)' }}>

          {/* Headline: YOUR ROADMAP */}
          <div className="ph">
            <h1 style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase', fontSize: 'clamp(28px,4vw,44px)', margin: 0 }}>
              Your Roadmap<span className="dot">.</span>
            </h1>
          </div>

          {/* Projects — moved to top, format unchanged */}
          {projects.length > 0 && (
            <section>
              <div className="ph"><h2>Your projects<span className="dot">.</span></h2></div>
              <div className="ptabs">
                {projects.map((p: any, i: number) => (
                  <button key={i} className="ptab" aria-selected={projectSel === i} onClick={() => setProjectSel(i)}>
                    <ProjectIcon i={i} /><span>{p.title}</span>
                  </button>
                ))}
              </div>
              {projects[projectSel] && (() => {
                const p = projects[projectSel]
                return (
                  <div className="pcard">
                    <div className="top">
                      <h3>{p.title}<span className="dot">.</span></h3>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {p.stage  && <span className={stageClass(p.stage)}>{p.stage}</span>}
                        {p.status && p.status !== p.stage && <span className={stageClass(p.status)}>{p.status}</span>}
                      </div>
                    </div>
                    <p className="promise">{p.promise}</p>
                    <div className="om">
                      {p.outcome && <div><p className="lab">Project outcome</p><p>{p.outcome}</p></div>}
                      {p.measure && <div><p className="lab">What we&apos;ll measure</p><p>{p.measure}</p></div>}
                    </div>
                    {p.months?.length > 0 && rhythm.length > 0 && (
                      <div className="track" style={{ '--n': p.months.length } as React.CSSProperties}>
                        {p.months.map((m: string, j: number) => {
                          const isDone = j < curMonthIdx, isCur = j === curMonthIdx
                          return (
                            <div key={j} className={`step${isDone ? ' done' : ''}${isCur ? ' cur' : ''}`}>
                              <p className="lab">{rhythm[j]?.month || ''}</p>
                              <p>{m}</p>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })()}
            </section>
          )}

          {/* Where you are now / going — moved directly under Projects, now interactive */}
          {(d.now || d.then) && (
            <section className="g g-2">
              {/* Toggle buttons */}
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10, marginBottom: 4 }}>
                <button onClick={() => setNowThen('now')} style={{
                  flex: 1, padding: '10px 16px', borderRadius: 10, cursor: 'pointer',
                  border: `2px solid ${nowThen === 'now' ? 'var(--forest)' : 'var(--f25)'}`,
                  background: nowThen === 'now' ? 'var(--forest)' : '#fff',
                  color: nowThen === 'now' ? 'var(--sand)' : 'var(--f65)',
                  fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 14, textTransform: 'uppercase',
                }}>Where you are now</button>
                <button onClick={() => setNowThen('then')} style={{
                  flex: 1, padding: '10px 16px', borderRadius: 10, cursor: 'pointer',
                  border: `2px solid ${nowThen === 'then' ? 'var(--lime)' : 'var(--f25)'}`,
                  background: nowThen === 'then' ? 'var(--lime)' : '#fff',
                  color: nowThen === 'then' ? 'var(--forest)' : 'var(--f65)',
                  fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 14, textTransform: 'uppercase',
                }}>Where you&apos;re going</button>
              </div>
              {nowThen === 'now' && d.now && (
                <div className="box" style={{ gridColumn: '1 / -1', border: '2px dashed var(--f25)', transform: 'rotate(-1.5deg)' }}>
                  <p className="lab" style={{ marginBottom: 14 }}>Where you are now</p>
                  <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 12 }}>
                    {d.now.map((item: string, i: number) => (
                      <li key={i} className="task" style={{ background: 'transparent', padding: 0 }}>
                        <span style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--f10)', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>✕</span>
                        <span style={{ fontSize: 15.5 }}>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {nowThen === 'then' && d.then && (
                <div className="box forest" style={{ gridColumn: '1 / -1', transform: 'rotate(1.5deg)' }}>
                  <p className="lab" style={{ marginBottom: 14, color: 'var(--lime)' }}>Where you&apos;re going</p>
                  <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 12 }}>
                    {d.then.map((item: string, i: number) => (
                      <li key={i} className="task" style={{ background: 'transparent', padding: 0 }}>
                        <span style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--lime)', color: 'var(--forest)', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>✓</span>
                        {/* Fixed: explicit color so text is readable on forest bg */}
                        <span style={{ fontSize: 15.5, color: 'var(--sand)' }}>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Why it matters — heading bold, copy color fixed */}
          {d.why && (
            <section className="box forest" style={{ padding: 'clamp(24px,3vw,40px)' }}>
              <p className="lab" style={{ color: 'var(--lime)', marginBottom: 16 }}>Why it matters</p>
              <h2 style={{ marginBottom: 20, fontWeight: 900, color: 'var(--sand)' }}>&ldquo;{d.why.quote}&rdquo;</h2>
              <p className="intro" style={{ color: 'var(--sand)' }}>{d.why.because}</p>
            </section>
          )}

          {/* IMPORTANT DATES — renamed, horizontal boxes, key moments (big:true) only */}
          {keyDates.filter((kd: any) => kd.big).length > 0 && (
            <section>
              <div className="ph"><h2 style={{ textTransform: 'uppercase', fontFamily: 'var(--font-heading)' }}>Important Dates<span className="dot">.</span></h2></div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
                {keyDates.filter((kd: any) => kd.big).map((kd: any, i: number) => {
                  const days = daysUntil(kd.date)
                  const past = days < 0
                  return (
                    <div key={i} style={{
                      background: past ? 'var(--f10)' : 'var(--forest)', borderRadius: 14,
                      padding: 'clamp(14px,2vw,20px)', flex: '1 1 160px', maxWidth: 220, opacity: past ? 0.65 : 1,
                    }}>
                      <b style={{ display: 'block', fontFamily: 'var(--font-heading)', fontSize: 'clamp(15px,1.6vw,18px)', textTransform: 'uppercase', color: past ? 'var(--f65)' : 'var(--lime)', marginBottom: 8 }}>{kd.label}</b>
                      <p style={{ fontSize: 14, color: past ? 'var(--f65)' : 'var(--sand)', margin: 0, lineHeight: 1.4 }}>{kd.title}</p>
                      {!past && <p style={{ marginTop: 6, fontSize: 11, color: 'rgba(244,239,229,0.45)', fontFamily: 'var(--font-mono)' }}>
                        {days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}
                      </p>}
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* "How you get clients" replaced with SHTC — same interactive structure */}
          <section className="forest" style={{ borderRadius: 24, padding: 'clamp(22px,3vw,36px)' }}>
            <div className="ph"><h2 style={{ color: 'var(--sand)' }}>Seen, Heard, Trusted and Chosen<span className="dot">.</span></h2></div>
            <p style={{ color: 'rgba(244,239,229,0.75)', marginBottom: 24, fontSize: 16, lineHeight: 1.6 }}>
              The Authentic Authority Formula is Seen + Heard + Trusted = Chosen, and each part answers one question the right people ask before they work with you. Authority is built when all four parts work together, so the Formula is also the order in which we build it with every client.
            </p>
            <div className="ftabs">
              {SHTC.map((s, i) => (
                <button key={i} className="ftab" aria-selected={shtcSel === i} onClick={() => setShtcSel(i)}>
                  {s.stage}
                  <small>{s.question}</small>
                </button>
              ))}
            </div>
            {SHTC[shtcSel] && (
              <div className="fpanel">
                <div>
                  <p className="lab" style={{ color: 'var(--lime)' }}>{SHTC[shtcSel].stage}</p>
                  <p className="big" style={{ color: 'var(--sand)' }}>{SHTC[shtcSel].question}<span className="dot">.</span></p>
                  <p style={{ color: 'rgba(244,239,229,0.8)', fontSize: 16, lineHeight: 1.6 }}>{SHTC[shtcSel].meaning}</p>
                </div>
                <div className="target">
                  <p className="lab" style={{ color: 'rgba(244,239,229,0.5)', marginBottom: 8 }}>What we build with you</p>
                  <b style={{ fontSize: 16, color: 'var(--sand)', lineHeight: 1.4 }}>{SHTC[shtcSel].builds}</b>
                </div>
              </div>
            )}
          </section>

          {/* YOUR AUTHORITY ADVANTAGE EXPERIENCE — renamed, 4 rows instead of 4 boxes, last section */}
          {cadence.length > 0 && (
            <section>
              <h2 style={{ marginBottom: 20, fontFamily: 'var(--font-heading)', textTransform: 'uppercase' }}>
                Your Authority Advantage Experience<span className="dot">.</span>
              </h2>
              <div style={{ display: 'grid', gap: 14 }}>
                {cadence.map((c: any, i: number) => (
                  <div key={i} style={{
                    display: 'grid', gridTemplateColumns: '80px 1fr', gap: 20, alignItems: 'start',
                    background: '#fff', borderRadius: 16, padding: 'clamp(16px,2vw,24px)',
                    border: '1px solid var(--f10)',
                  }}>
                    <div style={{ background: 'var(--forest)', color: 'var(--lime)', borderRadius: 10,
                      padding: '10px 8px', textAlign: 'center', fontFamily: 'var(--font-heading)',
                      fontSize: 22, fontWeight: 900, lineHeight: 1 }}>
                      {c.when?.slice(0, 1)}
                      <p style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'rgba(244,239,229,0.6)', marginTop: 4, letterSpacing: '0.07em', textTransform: 'uppercase' }}>{c.when}</p>
                    </div>
                    <div>
                      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
                        {c.items.map((item: string, j: number) => (
                          <li key={j} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 15 }}>
                            <span style={{ color: 'var(--lime)', fontWeight: 700, flexShrink: 0 }}>✓</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                      {c.note && <p className="muted" style={{ marginTop: 8, fontSize: 13 }}>{c.note}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Ben's note removed from Roadmap — moved to Home */}
        </div>
      </div>

      {/* ─── TASKS ─── */}
      <div className={`view ${tab === 'tasks' ? 'on' : ''}`}>
        <div className="page" style={{ display: 'grid', gap: 22 }}>
          <div className="ph">
            <div>
              <h1>Your tasks<span className="dot">.</span></h1>
              <p className="muted lab">{done} of {taskList.length} complete — {pct}%</p>
            </div>
            <div className="tview">
              {(['this', 'all'] as const).map(f => (
                <button key={f} aria-pressed={weekFilter === f} onClick={() => setWeekFilter(f)}>
                  {f === 'this' ? 'This week' : 'All tasks'}
                </button>
              ))}
            </div>
          </div>
          <div className="bar" style={{ height: 10 }}><span style={{ width: `${pct}%` }} /></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 16, alignItems: 'start' }}>
            {projects.map((p: any, colIdx: number) => {
              const projNum = colIdx + 1
              const projColour = [
                { bg: 'var(--forest)', text: 'var(--sand)' },
                { bg: 'var(--lime)',   text: 'var(--forest)' },
                { bg: '#fff',         text: 'var(--forest)', border: '2px solid var(--forest)' },
              ][colIdx] ?? { bg: 'var(--forest)', text: 'var(--sand)' }
              let colTasks = taskList.filter(t => +t.project === projNum)
                .sort((a, b) => String(a.due || a.week || '').localeCompare(String(b.due || b.week || '')))
              if (weekFilter === 'this') {
                colTasks = colTasks.filter(t => t.week && t.week >= weekStartStr && t.week <= weekEndStr)
              }
              const colDone = colTasks.filter(t => t.status === 'done').length
              const colPct  = colTasks.length ? Math.round((colDone / colTasks.length) * 100) : 0
              return (
                <div key={colIdx}>
                  {/* Project box with summary */}
                  <div style={{ background: projColour.bg, color: projColour.text, borderRadius: '14px 14px 0 0', padding: '14px 16px', border: (projColour as any).border || 'none' }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: p.promise ? 8 : 0 }}>
                      <span className={`k${colIdx === 1 ? ' k2' : colIdx === 2 ? ' k3' : ''}`} style={{ width: 32, height: 32, fontSize: 12 }}>{pad(projNum)}</span>
                      <b style={{ fontSize: 14, lineHeight: 1.3 }}>{p.title}</b>
                    </div>
                    {p.promise && <p style={{ fontSize: 12, opacity: 0.7, margin: '0 0 6px 42px', lineHeight: 1.4 }}>{p.promise}</p>}
                    <p style={{ fontSize: 11, opacity: 0.55, margin: '0 0 0 42px', fontFamily: 'var(--font-mono)' }}>{colDone} of {colTasks.length} done</p>
                  </div>
                  <div className="bar" style={{ borderRadius: 0 }}><span style={{ width: `${colPct}%` }} /></div>
                  {colTasks.length === 0 && <div className="empty" style={{ fontSize: 13, borderRadius: '0 0 14px 14px', margin: 0 }}>{weekFilter === 'this' ? 'No tasks this week' : 'No tasks'}</div>}
                  <div style={{ display: 'grid', gap: 1 }}>
                    {colTasks.map((t, ti) => {
                      const isLast   = ti === colTasks.length - 1
                      const taskWeek = t.week || ''
                      const isLocked = taskWeek > weekEndStr
                      const isDone   = t.status === 'done'
                      const today    = now.toISOString().slice(0, 10)
                      const isOverdue   = !isDone && !isLocked && t.due && t.due < today
                      const isDueThisWk = !isDone && !isLocked && t.week && t.week >= weekStartStr && t.week <= weekEndStr
                      let dueFmt = ''
                      if (t.due) {
                        const dt = new Date(t.due + 'T12:00:00')
                        dueFmt = `${ordinal(dt.getDate())} ${dt.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`
                      }
                      const isEditing = isAdmin && editingTask === t.id
                      return (
                        <div key={t.id} style={{
                          background: isDone ? 'rgba(162,194,2,0.06)' : isLocked ? 'var(--f10)' : '#fff',
                          borderRadius: isLast ? '0 0 14px 14px' : 0, padding: '12px 14px',
                          opacity: isLocked ? 0.5 : 1, borderBottom: isLast ? 'none' : '1px solid var(--f10)',
                        }}>
                          {isEditing ? (
                            /* Admin edit form */
                            <div style={{ display: 'grid', gap: 8 }}>
                              <input className="inp" defaultValue={t.title} onChange={e => setEditFields(f => ({ ...f, title: e.target.value }))} placeholder="Title" style={{ fontSize: 13 }} />
                              <input className="inp" defaultValue={t.due} onChange={e => setEditFields(f => ({ ...f, due: e.target.value }))} placeholder="Due date (YYYY-MM-DD)" style={{ fontSize: 13 }} />
                              <input className="inp" defaultValue={t.owner} onChange={e => setEditFields(f => ({ ...f, owner: e.target.value }))} placeholder="Owner" style={{ fontSize: 13 }} />
                              <select className="inp" defaultValue={t.status} onChange={e => setEditFields(f => ({ ...f, status: e.target.value }))} style={{ fontSize: 13 }}>
                                {['pending','in-progress','done','blocked'].map(s => <option key={s} value={s}>{s}</option>)}
                              </select>
                              <textarea className="inp ta" defaultValue={t.detail} onChange={e => setEditFields(f => ({ ...f, detail: e.target.value }))} rows={2} placeholder="Description" style={{ fontSize: 13 }} />
                              <div style={{ display: 'flex', gap: 8 }}>
                                <button className="btn lime" style={{ fontSize: 12, padding: '6px 12px' }}
                                  onClick={async () => {
                                    const updated = { ...t, ...editFields }
                                    setTaskList(prev => prev.map(x => x.id === t.id ? updated : x))
                                    setEditingTask(null); setEditFields({})
                                    await fetch('/api/admin/tasks', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, taskId: t.id, ...editFields }) })
                                  }}>Save</button>
                                <button className="btn ghost sm" style={{ fontSize: 12 }} onClick={() => { setEditingTask(null); setEditFields({}) }}>Cancel</button>
                                <button className="btn ghost sm" style={{ fontSize: 12, color: 'var(--pink)', marginLeft: 'auto' }}
                                  onClick={async () => {
                                    setTaskList(prev => prev.filter(x => x.id !== t.id))
                                    setEditingTask(null)
                                    await fetch('/api/admin/tasks', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, taskId: t.id }) })
                                  }}>Delete</button>
                              </div>
                            </div>
                          ) : (
                            <>
                              {/* Line 1: checkbox + title bold */}
                              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 5 }}>
                                <button type="button" className={`chk${isDone ? ' done' : ''}`}
                                  onClick={() => !isLocked && tick(t.id, t.status)} disabled={isLocked}
                                  aria-label={isDone ? 'Mark incomplete' : 'Mark complete'} style={{ marginTop: 2, flexShrink: 0 }} />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <b style={{ fontSize: 14, lineHeight: 1.4, textDecoration: isDone ? 'line-through' : 'none', color: isDone ? 'var(--f45)' : isLocked ? 'var(--f65)' : 'inherit', display: 'block' }}>{t.title}</b>
                                  {/* Line 2: date, status badge, owner */}
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 4 }}>
                                    {dueFmt && !isLocked && <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: isOverdue ? 'var(--pink)' : 'var(--f65)', fontWeight: isOverdue ? 700 : 400 }}>Due {dueFmt}</span>}
                                    {isOverdue  && <span style={{ background: 'var(--pink)', color: '#fff', borderRadius: 4, fontSize: 10, padding: '2px 5px', fontWeight: 700 }}>Overdue</span>}
                                    {isDueThisWk && !isOverdue && <span style={{ background: 'var(--lime)', color: 'var(--forest)', borderRadius: 4, fontSize: 10, padding: '2px 5px', fontWeight: 700 }}>This week</span>}
                                    {isLocked && <span style={{ background: 'var(--f25)', color: 'var(--f80)', borderRadius: 4, fontSize: 10, padding: '2px 5px', fontWeight: 600 }}>Locked</span>}
                                    {t.owner && <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--f65)', textTransform: 'uppercase' }}>{t.owner}</span>}
                                  </div>
                                  {/* Line 3: description */}
                                  {t.detail && !isLocked && <p style={{ fontSize: 13, color: 'var(--f65)', margin: '5px 0 0', lineHeight: 1.5 }}>{t.detail}</p>}
                                </div>
                                {isAdmin && <button type="button" className="btn ghost sm" style={{ fontSize: 11, padding: '3px 8px', flexShrink: 0 }} onClick={() => { setEditingTask(t.id); setEditFields({}) }}>Edit</button>}
                              </div>
                            </>
                          )}
                        </div>
                      )
                    })}
                  </div>
                  {/* Admin: add task */}
                  {isAdmin && (
                    <button className="btn ghost sm" style={{ width: '100%', marginTop: 8, fontSize: 12, borderRadius: 10 }}
                      onClick={async () => {
                        const newTask: Task = { id: `new-${Date.now()}`, client_slug: slug, project: projNum, owner: 'Cactus', type: 'task', title: 'New task', detail: '', week: weekStartStr, due: '', milestone: '', status: 'pending' }
                        setTaskList(prev => [...prev, newTask])
                        setEditingTask(newTask.id); setEditFields({})
                        await fetch('/api/admin/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, project: projNum, task: newTask }) })
                      }}>+ Add task</button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ─── SOCIAL ─── */}
      <div className={`view ${tab === 'social' ? 'on' : ''}`}>
        <div className="page">
          {/* "Be seen, be heard" header removed per brief */}
          <div className="ph" style={{ marginBottom: 'clamp(20px,3vw,32px)' }}>
            <div><h1>Social media<span className="dot">.</span></h1></div>
          </div>
          {d.social?.strategy || d.social?.weeks?.length ? (
            <SocialTab strategy={d.social?.strategy || null} weeks={d.social?.weeks || []} reelBank={d.social?.reelBank || []} slug={slug} initialTicks={socialTicks || []} />
          ) : (
            <div className="empty">Your social plan is being built. Check back soon.</div>
          )}
        </div>
      </div>

      {/* ─── SUBMIT (was Weekly) ─── */}
      <div className={`view ${tab === 'submit' ? 'on' : ''}`}>
        <div className="page">
          <div className="ph" style={{ marginBottom: 'clamp(20px,3vw,32px)' }}>
            <div>
              <p className="lab">Every Sunday 10am to Monday 1pm (UK time)</p>
              <h1>Submit your weekly review<span className="dot">.</span></h1>
            </div>
          </div>
          <div className="g g-hm">
            <div className="g">
              {submitted ? (
                <div className="box forest" style={{ padding: 48, textAlign: 'center' as const }}>
                  <div style={{ fontFamily: 'var(--font-heading)', fontSize: 56, color: 'var(--lime)', marginBottom: 16, lineHeight: 1 }}>✓</div>
                  <h2 style={{ marginBottom: 8, color: 'var(--sand)' }}>Submitted<span className="dot">.</span></h2>
                  <p style={{ opacity: 0.6, color: 'var(--sand)' }}>See you next week.</p>
                </div>
              ) : (
                <>
                  {/* Wrap Up the Week */}
                  <div className="box">
                    <h3 style={{ marginBottom: 18 }}>Wrap Up the Week<span className="dot">.</span></h3>
                    <div style={{ display: 'grid', gap: 14 }}>
                      {[
                        { label: "How's your week been?",             val: howsWeek,     set: setHowsWeek },
                        { label: "Let's hear about your personal wins.", val: personalWins, set: setPersonalWins },
                        { label: "Let's hear about your business wins.", val: businessWins, set: setBusinessWins },
                        { label: "Were there any challenges you faced?", val: challenges,   set: setChallenges },
                      ].map(({ label, val, set }, i) => (
                        <div key={i} className="field">
                          <label className="lab">{label}</label>
                          <textarea className="inp ta" value={val} onChange={e => set(e.target.value)} rows={3} placeholder="Write here…" />
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* HOW ARE YOU FLYING */}
                  <div className="box">
                    <p className="lab" style={{ marginBottom: 6, fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>How are you flying this week?</p>
                    <h3 style={{ marginBottom: 18 }}>HOW ARE YOU FLYING<span className="dot">?</span></h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
                      {FEELINGS.map((f, fi) => {
                        const icons = ['✈️', '🛫', '🪑', '🛬']
                        return (
                          <button key={f.id} type="button" onClick={() => setHowFeeling(f.id)} style={{
                            textAlign: 'left', padding: '16px 18px', borderRadius: 14, cursor: 'pointer',
                            border: `2px solid ${howFeeling === f.id ? 'var(--forest)' : 'var(--f25)'}`,
                            background: howFeeling === f.id ? 'var(--forest)' : '#fff',
                            color: howFeeling === f.id ? 'var(--sand)' : 'var(--forest)',
                          }}>
                            <span style={{ fontSize: 20, display: 'block', marginBottom: 8 }}>{icons[fi]}</span>
                            <b style={{ display: 'block', fontFamily: 'var(--font-heading)', fontSize: 15, textTransform: 'uppercase', marginBottom: 5 }}>{f.label}</b>
                            <p style={{ fontSize: 12, opacity: howFeeling === f.id ? 0.75 : 0.6, margin: 0, lineHeight: 1.45 }}>{f.desc}</p>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                  {/* YOUR NUMBERS */}
                  {dashM.length > 0 && (
                    <div className="box">
                      <div style={{ marginBottom: 18 }}>
                        <p className="lab" style={{ marginBottom: 4, fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>Your numbers</p>
                        <h3>YOUR METRICS<span className="dot">.</span></h3>
                        <p style={{ fontSize: 13, color: 'var(--f65)', marginTop: 6 }}>Live numbers as they stand right now.</p>
                      </div>
                      {/* Header row */}
                      <div style={{ display: 'grid', gridTemplateColumns: '48px minmax(0,1fr) 160px', gap: 14, padding: '0 0 8px', borderBottom: '2px solid var(--forest)' }}>
                        <div />
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--f65)' }}>Metric</span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--f65)' }}>This week</span>
                      </div>
                      <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                        {dashM.map((m: any, mi: number) => {
                          const isBig = mi < 3
                          return (
                            <div key={mi} style={{
                              display: 'grid', gridTemplateColumns: '48px minmax(0,1fr) 160px',
                              gap: 14, alignItems: 'center', background: '#fff', borderRadius: 16,
                              padding: '14px 16px', border: isBig ? '2px solid var(--forest)' : 'none',
                            }}>
                              <span className={isBig ? 'k' : ''} style={{ width: 40, height: 40, fontSize: 13, background: isBig ? undefined : 'var(--f10)', color: isBig ? undefined : 'var(--f65)', borderRadius: 10, display: 'grid', placeItems: 'center', fontFamily: 'var(--font-heading)', fontWeight: 700 }}>
                                {isBig ? pad(mi + 1) : (mi - 2)}
                              </span>
                              <div>
                                <b style={{ display: 'block', fontSize: 15, lineHeight: 1.3 }}>{m.metric}</b>
                                {m.description && <span style={{ display: 'block', fontSize: 13, color: 'var(--f65)', marginTop: 3 }}>{m.description}</span>}
                                {m.target && <span style={{ display: 'block', fontSize: 12, color: 'var(--f65)', marginTop: 2 }}>Target: {m.target}</span>}
                              </div>
                              <input type="number" className="inp" placeholder="Enter number" value={numbers[m.metric] || ''}
                                onChange={e => setNumbers(prev => ({ ...prev, [m.metric]: Number(e.target.value) }))}
                                style={{ fontSize: 15, fontWeight: 700, textAlign: 'center' }} />
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                  {/* ANYTHING ELSE */}
                  <div className="box">
                    <p style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>ANYTHING ELSE</p>
                    <p style={{ fontSize: 13, color: 'var(--f65)', marginBottom: 14 }}>Tell us anything, ask questions or say where you need help.</p>
                    <textarea className="inp ta" value={anythingElse} onChange={e => setAnythingElse(e.target.value)} rows={4} placeholder="Questions, blockers, anything on your mind…" />
                  </div>
                  <button className="btn lime" onClick={handleSubmit}
                    disabled={submitting || !howFeeling}
                    style={{ opacity: (submitting || !howFeeling) ? 0.5 : 1, fontSize: 15, padding: '15px 0' }}>
                    {submitting ? 'Submitting…' : 'Submit weekly review →'}
                  </button>
                </>
              )}
            </div>
            <div className="box">
              <h3 style={{ marginBottom: 16 }}>Your weekly reviews<span className="dot">.</span></h3>
              <div className="g">
                {checkins.length === 0 && <p className="muted">No reviews submitted yet.</p>}
                {checkins.slice(0, 10).map(c => (
                  <div key={c.id} className="mitem">
                    <span style={{ fontFamily: 'var(--font-heading)', fontSize: 18, lineHeight: 1 }}>W</span>
                    <div>
                      <b>{c.week_start}</b>
                      <div style={{ display: 'flex', gap: 2, marginTop: 2 }}>
                        {Array.from({ length: c.rating }).map((_, i) => <span key={i} style={{ color: 'var(--lime)', fontSize: 13 }}>★</span>)}
                      </div>
                    </div>
                    <span className="chip st-agreed">Submitted</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── DASHBOARD (was Progress) ─── */}
      <div className={`view ${tab === 'dashboard' ? 'on' : ''}`}>
        <div className="page" style={{ display: 'grid', gap: 28 }}>
          <div className="ph">
            <h1 style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase' }}>
              Your Business Dashboard<span className="dot">.</span>
            </h1>
          </div>

          {/* WHERE WE ARE RIGHT NOW — kband + metric cards */}
          <section>
            <div className="ph" style={{ marginBottom: 20 }}>
              <div>
                <p className="lab" style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
                  {latestCheckin ? `Last updated ${fmtDateFull(latestCheckin.week_start)}` : 'No data yet'}
                </p>
                <h2 style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase', fontSize: 'clamp(20px,2.4vw,30px)', margin: 0 }}>Where we are right now<span className="dot">.</span></h2>
              </div>
              {latestCheckin && (
                <span className={`pill on`} style={{ background: 'var(--lime)', color: 'var(--forest)', alignSelf: 'center' }}>
                  Week {fmtDateFull(latestCheckin.week_start)}
                </span>
              )}
            </div>

            {/* kband — ring + 4 task counts */}
            <div className="kband">
              <Ring pct={pct} size={150} stroke={14} label="complete" />
              <div className="kcounts">
                {[
                  { label: 'Total tasks',   val: taskList.length,                                       s: undefined },
                  { label: 'Complete',      val: taskList.filter(t => t.status === 'done').length,      s: 'var(--lime)' },
                  { label: 'In progress',   val: taskList.filter(t => t.status === 'in-progress').length, s: 'var(--forest)' },
                  { label: 'Outstanding',   val: taskList.filter(t => t.status === 'pending').length,   s: 'var(--pink)' },
                ].map((kc, i) => (
                  <div key={i} className="kc" style={{ '--s': kc.s } as React.CSSProperties}>
                    <strong>{kc.val}</strong>
                    <span>{kc.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Big 3 metric cards */}
            {bigMetrics.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <p className="lab" style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 14 }}>Your Big 3</p>
                <div className="nums">
                  {bigMetrics.map((m: any, i: number) => {
                    const latest = latestCheckin?.numbers?.[m.metric] ?? null
                    const tgt = m.target ? Number(m.target) : null
                    const pctM = (tgt && latest !== null) ? Math.min(100, Math.round((latest / tgt) * 100)) : null
                    const toGo = (tgt && latest !== null) ? Math.max(0, tgt - latest) : null
                    return (
                      <div key={i} className="num">
                        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(244,239,229,0.6)', margin: 0 }}>{m.metric}</p>
                        <strong>{latest !== null ? latest.toLocaleString() : '—'}</strong>
                        {m.description && <p style={{ margin: 0, fontSize: 14, opacity: 0.75 }}>{m.description}</p>}
                        {tgt && (
                          <div className="meter">
                            <div className="row"><span>Target: {tgt.toLocaleString()}</span><b>{pctM !== null ? `${pctM}%` : ''}</b></div>
                            <div className="bar"><span style={{ width: `${pctM ?? 0}%` }} /></div>
                          </div>
                        )}
                        {toGo !== null && <p style={{ fontSize: 13, color: 'rgba(244,239,229,0.5)', margin: 0 }}>{toGo === 0 ? '✓ Target reached' : `${toGo.toLocaleString()} to go`}</p>}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Other metrics — card grid */}
            {otherMetrics.length > 0 && (
              <div>
                <p className="lab" style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 14 }}>Other metrics</p>
                <div className="mgrid">
                  {otherMetrics.map((m: any, i: number) => {
                    const latest  = latestCheckin?.numbers?.[m.metric] ?? null
                    const tgt     = m.target ? Number(m.target) : null
                    const pctM    = (tgt && latest !== null) ? Math.min(100, Math.round((latest / tgt) * 100)) : null
                    const toGo    = (tgt && latest !== null) ? Math.max(0, tgt - latest) : null
                    // Status colour
                    const statusCol = pctM === null ? 'var(--f25)' : pctM >= 80 ? 'var(--lime)' : pctM >= 50 ? '#E0A100' : 'var(--pink)'
                    return (
                      <div key={i} className="mcard" style={{ '--s': statusCol } as React.CSSProperties}>
                        <div className="mh">
                          <span className="mn">{m.metric}</span>
                          {pctM !== null && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: statusCol, fontWeight: 700 }}>{pctM}%</span>}
                        </div>
                        <div className="mv">
                          <strong>{latest !== null ? latest.toLocaleString() : '—'}</strong>
                          {tgt && <span>of {tgt.toLocaleString()} target</span>}
                        </div>
                        {m.description && <p style={{ margin: 0, fontSize: 14, color: 'var(--f65)', lineHeight: 1.4 }}>{m.description}</p>}
                        {toGo !== null && (
                          <div>
                            <div className="bar" style={{ marginBottom: 6 }}><span style={{ width: `${pctM ?? 0}%`, background: statusCol }} /></div>
                            <span style={{ fontSize: 13, color: 'var(--f65)' }}>{toGo === 0 ? '✓ Target reached' : `${toGo.toLocaleString()} to go`}</span>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {dashM.length === 0 && (
              <div className="empty" style={{ marginTop: 24 }}>
                <p style={{ margin: 0, fontSize: 15 }}>No metrics set up yet.</p>
                {isAdmin && <p style={{ margin: '8px 0 0', fontSize: 13 }}>Add metrics in the <a href={`/admin/clients/${slug}`} style={{ color: 'var(--forest)', fontWeight: 700 }}>client setup</a>.</p>}
              </div>
            )}
          </section>

          {/* YOUR PERFORMANCE HISTORY */}
          {dashM.length > 0 && checkins.length > 0 && (
            <section>
              <h2 style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase', fontSize: 'clamp(14px,1.8vw,18px)', marginBottom: 16 }}>
                Your Performance History
              </h2>
              <div style={{ display: 'grid', gap: 10 }}>
                {dashM.map((m: any, i: number) => {
                  const history = checkins
                    .filter(c => c.numbers?.[m.metric] !== undefined)
                    .map((c, ci) => ({
                      date: c.week_start,
                      value: c.numbers[m.metric],
                      prev: checkins[ci + 1]?.numbers?.[m.metric] ?? null,
                    }))
                    .sort((a, b) => a.date.localeCompare(b.date))
                  const isExpanded = expandedMetrics.has(m.metric)
                  return (
                    <div key={i} className="box" style={{ padding: 0, overflow: 'hidden' }}>
                      <button type="button" onClick={() => setExpandedMetrics(prev => { const s = new Set(prev); s.has(m.metric) ? s.delete(m.metric) : s.add(m.metric); return s })}
                        style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
                        <b style={{ fontSize: 15 }}>{m.metric}</b>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--f65)' }}>{history.length} entries {isExpanded ? '↑' : '↓'}</span>
                      </button>
                      {isExpanded && (
                        <div style={{ padding: '0 18px 16px', borderTop: '1px solid var(--f10)' }}>
                          {history.length === 0 ? <p className="muted" style={{ paddingTop: 10, fontSize: 14 }}>No data yet.</p> : (
                            <div style={{ display: 'grid', gap: 8, paddingTop: 12 }}>
                              {history.map((h, j) => (
                                <div key={j} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                                  <span style={{ color: 'var(--f65)' }}>{fmtDateFull(h.date)}</span>
                                  <strong>{h.value}</strong>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* PREVIOUS WEEKLY REPORTS */}
          {checkins.length > 0 && (
            <section>
              <h2 style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase', fontSize: 'clamp(14px,1.8vw,18px)', marginBottom: 16 }}>
                Previous Weekly Reports
              </h2>
              <div style={{ display: 'grid', gap: 10 }}>
                {checkins.map(c => {
                  const isExpanded = expandedReports.has(c.id)
                  const prevCheckin = checkins[checkins.indexOf(c) + 1]
                  return (
                    <div key={c.id} className="box" style={{ padding: 0, overflow: 'hidden' }}>
                      <button type="button" onClick={() => setExpandedReports(prev => { const s = new Set(prev); s.has(c.id) ? s.delete(c.id) : s.add(c.id); return s })}
                        style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                          <b style={{ fontSize: 15 }}>Week of {fmtDateFull(c.week_start)}</b>
                          <div style={{ display: 'flex', gap: 2 }}>
                            {Array.from({ length: c.rating }).map((_, i) => <span key={i} style={{ color: 'var(--lime)', fontSize: 11 }}>★</span>)}
                          </div>
                        </div>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--f65)' }}>{isExpanded ? '↑' : '↓'}</span>
                      </button>
                      {isExpanded && (
                        <div style={{ padding: '0 18px 18px', borderTop: '1px solid var(--f10)' }}>
                          {/* Numbers with change from prev week */}
                          {c.numbers && Object.keys(c.numbers).length > 0 && (
                            <div style={{ marginTop: 14, marginBottom: 14 }}>
                              <p className="lab" style={{ marginBottom: 10 }}>Numbers</p>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                                {Object.entries(c.numbers).map(([k, v]) => {
                                  const prev = prevCheckin?.numbers?.[k]
                                  const diff = (prev !== undefined && prev !== null) ? (v as number) - prev : null
                                  return (
                                    <div key={k} style={{ background: 'var(--f10)', borderRadius: 10, padding: '8px 14px' }}>
                                      <p style={{ fontSize: 10, color: 'var(--f65)', marginBottom: 2, textTransform: 'uppercase', fontFamily: 'var(--font-mono)', letterSpacing: '0.07em' }}>{k}</p>
                                      <strong style={{ fontSize: 20 }}>{v as any}</strong>
                                      {diff !== null && <span style={{ fontSize: 11, marginLeft: 6, color: diff > 0 ? 'var(--lime)' : diff < 0 ? 'var(--pink)' : 'var(--f65)', fontWeight: 700 }}>
                                        {diff > 0 ? `+${diff}` : diff < 0 ? `${diff}` : '—'}
                                      </span>}
                                    </div>
                                  )
                                })}
                              </div>
                            </div>
                          )}
                          {c.wins && <div style={{ marginBottom: 12 }}><p className="lab" style={{ marginBottom: 5 }}>Wins &amp; review</p><p style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap', color: 'var(--f80)' }}>{c.wins}</p></div>}
                          {c.challenges && <div><p className="lab" style={{ marginBottom: 5 }}>Challenges</p><p style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap', color: 'var(--f80)' }}>{c.challenges}</p></div>}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Task completion ring — kept from original Progress page */}
          <div className="box">
            <h3 style={{ marginBottom: 20 }}>Task completion<span className="dot">.</span></h3>
            <div className="tk" style={{ gridTemplateColumns: 'auto 1fr' }}>
              <div className="ringbox"><Ring pct={pct} size={160} stroke={16} /></div>
              <div className="kcounts">
                {[{ n: done, l: 'Done' }, { n: taskList.length - done, l: 'To do' }, { n: taskList.length, l: 'Total' }].map((item, i) => (
                  <div key={i} className="kc"><strong>{item.n}</strong><span>{item.l}</span></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer style={{ padding: 'clamp(20px,3vw,32px) max(5vw,18px)', borderTop: '1px solid var(--f10)', display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--f65)' }}>
        <span>{d.programme} · {d.client?.name} · {d.period?.label}</span>
        <span>Built with Cactus Collective</span>
      </footer>
    </>
  )
}
