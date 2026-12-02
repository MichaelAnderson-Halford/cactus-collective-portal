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
  const s = ['th','st','nd','rd'], v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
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

function Ring({ pct, size = 100, stroke = 10, label = 'complete' }: { pct: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ * (1 - pct / 100)
  return (
    <div className="ringw" style={{ width: size, height: size, position: 'relative' }}>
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

const SHTC = [
  { stage: 'Seen',    question: 'Do they notice me?',      meaning: 'The right audience can find you, and your brand reflects your expertise.',                                         builds: 'Visibility Planner and Brand Guide' },
  { stage: 'Heard',   question: 'Do they understand me?',  meaning: 'Your audience knows what you stand for, what you do and why your view matters.',                                    builds: 'Messaging Playbook and Offer Upgrade' },
  { stage: 'Trusted', question: 'Do they believe me?',     meaning: 'Your audience has credible reasons to believe in your expertise.',                                                  builds: 'Expert in Action Interview and Signature Story' },
  { stage: 'Chosen',  question: 'Is saying yes easy?',     meaning: 'Your offer, your pricing and the way clients buy from you make the decision simple.',                                builds: 'Shaped through your offer and your 90 Day Business Roadmap' },
]

const FEELINGS = [
  { id: 'bloom',    label: 'In full bloom',   desc: 'On the whole, I feel really good about where things are. I\'m confident in what I\'m doing, I can see progress and I feel positive about where the business is heading.' },
  { id: 'strong',   label: 'Growing strong',  desc: 'Things feel steady. There\'s a lot going on and some of it\'s a challenge, but I\'m coping. I\'m still moving forward and confident in the direction we are going.' },
  { id: 'watering', label: 'Needs watering',  desc: 'I\'m getting by, but it feels harder than I think it should. I\'m a bit tired, and at times I\'m feeling unsure and unfocused.' },
  { id: 'wilting',  label: 'Wilting',         desc: 'I\'m finding things tough at the moment. I feel stuck, overwhelmed and unsure where to go next.' },
]

const FEELING_RATING: Record<string,number> = { bloom: 5, strong: 4, watering: 2, wilting: 1 }

export default function Portal({ data, tasks, checkins, slug, socialTicks }: {
  data: any; tasks: Task[]; checkins: Checkin[]; slug: string
  socialTicks?: { item_type: 'post' | 'reel'; item_id: string; done: boolean }[]
}) {
  const [tab,          setTab]          = useState('home')
  const [taskList,     setTaskList]     = useState<Task[]>(tasks)
  const [weekFilter,   setWeekFilter]   = useState('all')
  const [projectSel,   setProjectSel]   = useState(0)
  const [nowThen,      setNowThen]      = useState<'now'|'then'>('now')
  const [shtcSel,      setShtcSel]      = useState(0)
  const [howsWeek,     setHowsWeek]     = useState('')
  const [personalWins, setPersonalWins] = useState('')
  const [businessWins, setBusinessWins] = useState('')
  const [challenges,   setChallenges]   = useState('')
  const [howFeeling,   setHowFeeling]   = useState('')
  const [numbers,      setNumbers]      = useState<Record<string,number>>({})
  const [anythingElse, setAnythingElse] = useState('')
  const [submitting,   setSubmitting]   = useState(false)
  const [submitted,    setSubmitted]    = useState(false)
  const [expandedReports, setExpandedReports] = useState<Set<string>>(new Set())
  const [expandedMetrics, setExpandedMetrics] = useState<Set<string>>(new Set())
  const [now,          setNow]          = useState(new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const d        = data || {}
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

  const done = taskList.filter(t => t.status === 'done').length
  const pct  = taskList.length ? Math.round((done / taskList.length) * 100) : 0

  const thisWeekCheckin = checkins.find(c => c.week_start >= weekStartStr && c.week_start <= weekEndStr)

  // Window status
  const { windowOpen, windowStatus } = (() => {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London', weekday: 'short',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now)
    const p = Object.fromEntries(parts.map(x => [x.type, x.value]))
    const wd = p.weekday, h = +p.hour
    const open = (wd === 'Sun' && h >= 10) || (wd === 'Mon' && h < 13)
    let status: 'due' | 'complete' | 'missed' | 'closed'
    if (thisWeekCheckin)       status = 'complete'
    else if (open)             status = 'due'
    else if (wd === 'Sun' && h < 10) status = 'closed'
    else                       status = 'missed'
    return { windowOpen: open, windowStatus: status }
  })()

  // Date range display
  const periodStart = d.period?.start ? fmtDateFull(d.period.start) : ''
  const periodEnd   = d.period?.end   ? fmtDateFull(d.period.end)   : ''

  // Quarter badge
  const quarterBadge = (() => {
    if (!d.period?.end) return ''
    const dt = new Date(d.period.end + 'T12:00:00')
    const q = Math.ceil((dt.getMonth() + 1) / 3)
    return `Quarter ${QUARTER_WORDS[q]} ${dt.getFullYear()}`
  })()

  // Days remaining
  const daysRemaining = (() => {
    if (!d.period?.end) return null
    const end = new Date(d.period.end + 'T23:59:59')
    return Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 86400000))
  })()

  function daysUntil(dateStr: string) {
    const target = new Date(dateStr + 'T12:00:00')
    const today  = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    return Math.ceil((target.getTime() - today.getTime()) / 86400000)
  }

  async function tick(taskId: string, current: string) {
    const next = current === 'done' ? 'pending' : 'done'
    setTaskList(prev => prev.map(t => t.id === taskId ? { ...t, status: next } : t))
    await toggleTaskStatus(slug, taskId, next)
  }

  async function handleSubmit() {
    if (!howFeeling) return
    setSubmitting(true)
    const wins = [
      howsWeek     && `How was your week:\n${howsWeek}`,
      personalWins && `Personal wins:\n${personalWins}`,
      businessWins && `Business wins:\n${businessWins}`,
    ].filter(Boolean).join('\n\n')
    const challengesText = challenges + (anythingElse ? `\n\nAnything else:\n${anythingElse}` : '')
    await submitWeeklyCheckin(slug, weekStartStr, {
      rating: FEELING_RATING[howFeeling] || 3,
      wins, challenges: challengesText, numbers,
    })
    setSubmitting(false)
    setSubmitted(true)
  }

  const heroPhoto  = d.hero?.photo  ? `/img/${d.hero.photo}`  : null
  const heroCutout = d.hero?.cutout ? `/img/${d.hero.cutout}` : null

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
        <img src="/img/logo.png" alt="Cactus Creative" height={52} />
        <nav className="links" aria-label="Portal sections">
          {tabs.map(t => (
            <a key={t.id} href="#" className={tab === t.id ? 'on' : ''} onClick={e => { e.preventDefault(); setTab(t.id) }}>
              {t.label}
            </a>
          ))}
        </nav>
        <span className="who">{d.client?.name}</span>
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
        <div className="band forest" style={{ paddingTop: 'clamp(28px,4vw,44px)', paddingBottom: 'clamp(28px,4vw,44px)' }}>
          <div className="wrap">
            <div className="hero" style={{ alignItems: 'flex-start', gap: 'clamp(20px,3vw,40px)' }}>
              <div style={{ flex: 1 }}>
                {/* Date range, quarter, days remaining */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
                  {periodStart && periodEnd && (
                    <span className="pill" style={{ background: 'rgba(255,255,255,0.12)', color: 'var(--sand)', fontSize: 14, fontWeight: 600 }}>
                      {periodStart} – {periodEnd}
                    </span>
                  )}
                  {quarterBadge && (
                    <span className="pill on" style={{ fontSize: 14 }}>{quarterBadge}</span>
                  )}
                  {daysRemaining !== null && (
                    <span className="pill" style={{ background: 'rgba(162,194,2,0.2)', color: 'var(--lime)', fontSize: 14, fontWeight: 700 }}>
                      {daysRemaining} days remaining
                    </span>
                  )}
                </div>

                {/* Weekly review banner */}
                <div style={{
                  background: '#fff',
                  borderRadius: 16,
                  padding: 'clamp(16px,2vw,24px)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12,
                  maxWidth: 560,
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: '0 0 6px', fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--forest)', fontWeight: 700 }}>
                      YOUR NEXT WEEKLY REVIEW
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      {windowStatus === 'complete' && (
                        <span style={{ background: 'var(--lime)', color: 'var(--forest)', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Complete ✓</span>
                      )}
                      {windowStatus === 'due' && (
                        <span style={{ background: '#a2c202', color: '#183a2b', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Due now</span>
                      )}
                      {windowStatus === 'missed' && (
                        <span style={{ background: 'var(--pink)', color: '#fff', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Missed</span>
                      )}
                      {windowStatus === 'closed' && (
                        <span style={{ background: 'rgba(251,36,128,0.15)', color: 'var(--pink)', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Closed</span>
                      )}
                      <span style={{ fontSize: 14, color: 'var(--f65)' }}>
                        {windowStatus === 'complete' && 'Submitted — well done.'}
                        {windowStatus === 'due'      && 'Open until Monday 1pm UK time'}
                        {windowStatus === 'missed'   && 'Opens again this Sunday at 10am'}
                        {windowStatus === 'closed'   && 'Opens this Sunday at 10am UK time'}
                      </span>
                    </div>
                  </div>
                  <button className="btn" style={{ background: 'var(--forest)', color: 'var(--lime)', fontSize: 13, padding: '10px 18px', whiteSpace: 'nowrap' }}
                    onClick={() => setTab('submit')}>
                    Update →
                  </button>
                </div>
              </div>

              {/* Hero photo — full image in fixed box, no arch crop */}
              {heroPhoto && (
                <div style={{ flexShrink: 0, width: 'clamp(130px,16vw,190px)', height: 'clamp(130px,16vw,190px)', borderRadius: 16, overflow: 'hidden', background: 'rgba(0,0,0,0.15)' }}>
                  <img
                    src={heroPhoto}
                    alt={d.hero?.photoAlt || d.client?.name || ''}
                    style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'center top', display: 'block' }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="page" style={{ display: 'grid', gap: 'clamp(24px,3vw,36px)' }}>
          {/* Message from Ben */}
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

          {/* North star */}
          {d.northStar && (
            <div className="sfocus">
              <p className="lab">North star</p>
              <p className="big">{d.northStar}<span className="dot">.</span></p>
            </div>
          )}
        </div>
      </div>

      {/* ─── ROADMAP ─── */}
      <div className={`view ${tab === 'roadmap' ? 'on' : ''}`}>
        <div className="page" style={{ display: 'grid', gap: 'clamp(32px,4vw,56px)' }}>

          <div className="ph">
            <h1 style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase', fontSize: 'clamp(28px,4vw,44px)', margin: 0 }}>
              Your Roadmap<span className="dot">.</span>
            </h1>
          </div>

          {/* Projects — at the top */}
          {projects.length > 0 && (
            <section>
              <div className="ptabs">
                {projects.map((p: any, i: number) => (
                  <button key={i} className="ptab" aria-selected={projectSel === i} onClick={() => setProjectSel(i)}>
                    <ProjectIcon i={i} /><span>{p.title}</span>
                  </button>
                ))}
              </div>
              {projects[projectSel] && (() => {
                const p = projects[projectSel]
                const rhythm = d.rhythm || []
                const planStart = d.period?.start ? new Date(d.period.start + 'T00:00:00') : null
                const curMonthIdx = planStart
                  ? Math.max(0, Math.min(rhythm.length - 1,
                      (now.getFullYear() - planStart.getFullYear()) * 12 + now.getMonth() - planStart.getMonth()))
                  : 0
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

          {/* Now / Then — interactive */}
          {(d.now || d.then) && (
            <section>
              <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
                <button
                  onClick={() => setNowThen('now')}
                  style={{ flex: 1, padding: '12px 20px', borderRadius: 12, border: `2px solid ${nowThen === 'now' ? 'var(--forest)' : 'var(--f25)'}`,
                    background: nowThen === 'now' ? 'var(--forest)' : '#fff',
                    color: nowThen === 'now' ? 'var(--sand)' : 'var(--f65)',
                    fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 15, textTransform: 'uppercase', cursor: 'pointer' }}>
                  Where you are now
                </button>
                <button
                  onClick={() => setNowThen('then')}
                  style={{ flex: 1, padding: '12px 20px', borderRadius: 12, border: `2px solid ${nowThen === 'then' ? 'var(--lime)' : 'var(--f25)'}`,
                    background: nowThen === 'then' ? 'var(--lime)' : '#fff',
                    color: nowThen === 'then' ? 'var(--forest)' : 'var(--f65)',
                    fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 15, textTransform: 'uppercase', cursor: 'pointer' }}>
                  Where you&apos;re going
                </button>
              </div>
              {nowThen === 'now' && d.now && (
                <div className="box" style={{ border: '2px dashed var(--f25)' }}>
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
                <div className="box forest">
                  <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 12 }}>
                    {d.then.map((item: string, i: number) => (
                      <li key={i} className="task" style={{ background: 'transparent', padding: 0 }}>
                        <span style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--lime)', color: 'var(--forest)', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>✓</span>
                        <span style={{ fontSize: 15.5, color: 'var(--sand)' }}>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Why it matters */}
          {d.why && (
            <section className="box forest" style={{ padding: 'clamp(24px,3vw,40px)' }}>
              <p className="lab" style={{ color: 'var(--lime)', marginBottom: 16 }}>Why it matters</p>
              <h2 style={{ marginBottom: 20, fontWeight: 900 }}>&ldquo;{d.why.quote}&rdquo;</h2>
              <p className="intro" style={{ color: 'var(--sand)' }}>{d.why.because}</p>
            </section>
          )}

          {/* IMPORTANT DATES — horizontal cards, key moments only */}
          {keyDates.filter((kd: any) => kd.big).length > 0 && (
            <section>
              <div className="ph"><h2 style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase' }}>Important Dates<span className="dot">.</span></h2></div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
                {keyDates.filter((kd: any) => kd.big).map((kd: any, i: number) => {
                  const days = daysUntil(kd.date)
                  const past = days < 0
                  return (
                    <div key={i} style={{
                      background: past ? 'var(--f10)' : 'var(--forest)',
                      borderRadius: 16, padding: 'clamp(16px,2vw,24px)',
                      minWidth: 160, flex: '1 1 160px', maxWidth: 240,
                      opacity: past ? 0.6 : 1,
                    }}>
                      <p style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(18px,2vw,22px)', fontWeight: 900,
                        color: past ? 'var(--f65)' : 'var(--lime)', margin: '0 0 8px', textTransform: 'uppercase' }}>
                        {kd.label}
                      </p>
                      <p style={{ fontSize: 14, color: past ? 'var(--f65)' : 'var(--sand)', margin: 0, lineHeight: 1.4 }}>
                        {kd.title}
                      </p>
                      {!past && (
                        <p style={{ marginTop: 8, fontSize: 12, color: 'rgba(244,239,229,0.5)', fontFamily: 'var(--font-mono)' }}>
                          {days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Seen, Heard, Trusted, Chosen — standard copy */}
          <section className="forest" style={{ borderRadius: 24, padding: 'clamp(22px,3vw,36px)' }}>
            <div className="ph" style={{ marginBottom: 20 }}>
              <div>
                <p className="lab" style={{ color: 'var(--lime)', marginBottom: 6 }}>The Method</p>
                <h2 style={{ margin: 0, color: 'var(--sand)' }}>Seen, Heard, Trusted and Chosen<span className="dot">.</span></h2>
              </div>
            </div>
            <p style={{ color: 'rgba(244,239,229,0.75)', marginBottom: 24, fontSize: 16, lineHeight: 1.6 }}>
              The Authentic Authority Formula is Seen + Heard + Trusted = Chosen, and each part answers one question the right people ask before they work with you.
              Authority is built when all four parts work together, so the Formula is also the order in which we build it with every client.
            </p>
            <div className="ftabs" style={{ marginBottom: 24 }}>
              {SHTC.map((s, i) => (
                <button key={i} className="ftab" aria-selected={shtcSel === i} onClick={() => setShtcSel(i)}>
                  {s.stage}
                </button>
              ))}
            </div>
            {SHTC[shtcSel] && (
              <div className="fpanel">
                <div>
                  <p className="lab" style={{ color: 'var(--lime)', marginBottom: 8 }}>{SHTC[shtcSel].question}</p>
                  <p className="big" style={{ color: 'var(--sand)', marginBottom: 12 }}>{SHTC[shtcSel].stage}<span className="dot">.</span></p>
                  <p style={{ color: 'rgba(244,239,229,0.8)', fontSize: 16, lineHeight: 1.6 }}>{SHTC[shtcSel].meaning}</p>
                </div>
                <div className="target">
                  <p className="lab" style={{ color: 'rgba(244,239,229,0.5)', marginBottom: 8 }}>What we build with you</p>
                  <b style={{ fontSize: 16, lineHeight: 1.4, color: 'var(--sand)' }}>{SHTC[shtcSel].builds}</b>
                </div>
              </div>
            )}
          </section>

          {/* YOUR AUTHORITY ADVANTAGE EXPERIENCE — cadence as rows */}
          {cadence.length > 0 && (
            <section>
              <div className="ph" style={{ marginBottom: 24 }}>
                <h2 style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase' }}>
                  Your Authority Advantage Experience<span className="dot">.</span>
                </h2>
              </div>
              <div style={{ display: 'grid', gap: 16 }}>
                {cadence.map((c: any, i: number) => (
                  <div key={i} style={{
                    display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 20, alignItems: 'start',
                    background: '#fff', borderRadius: 16, padding: 'clamp(16px,2vw,24px)',
                    border: '1px solid var(--f10)',
                  }}>
                    <div style={{ background: 'var(--forest)', color: 'var(--lime)', borderRadius: 12,
                      padding: '10px 14px', fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 900,
                      lineHeight: 1, textTransform: 'uppercase', textAlign: 'center', minWidth: 64 }}>
                      {c.when?.slice(0, 1)}
                      <p style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'rgba(244,239,229,0.6)', marginTop: 4, letterSpacing: '0.08em' }}>
                        {c.when}
                      </p>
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
                      {c.note && <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>{c.note}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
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
              {(['all', 'this'] as const).map(f => (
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
                .sort((a, b) => (a.due || a.week || '').localeCompare(b.due || b.week || ''))
              if (weekFilter === 'this') {
                colTasks = colTasks.filter(t => t.week && t.week >= weekStartStr && t.week <= weekEndStr)
              }
              const colDone = colTasks.filter(t => t.status === 'done').length
              const colPct  = colTasks.length ? Math.round((colDone / colTasks.length) * 100) : 0
              return (
                <div key={colIdx}>
                  {/* Project box header */}
                  <div style={{ background: projColour.bg, color: projColour.text, borderRadius: '16px 16px 0 0',
                    padding: '16px 18px', border: (projColour as any).border || 'none' }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                      <span className={`k${colIdx === 1 ? ' k2' : colIdx === 2 ? ' k3' : ''}`} style={{ width: 32, height: 32, fontSize: 12 }}>{pad(projNum)}</span>
                      <b style={{ fontSize: 15, lineHeight: 1.3 }}>{p.title}</b>
                    </div>
                    {p.promise && <p style={{ fontSize: 13, opacity: 0.75, margin: 0, lineHeight: 1.4 }}>{p.promise}</p>}
                    <p style={{ fontSize: 12, opacity: 0.6, marginTop: 6, marginBottom: 0, fontFamily: 'var(--font-mono)' }}>
                      {colDone} of {colTasks.length} done
                    </p>
                  </div>
                  <div className="bar" style={{ borderRadius: 0 }}><span style={{ width: `${colPct}%` }} /></div>

                  {colTasks.length === 0 && (
                    <div className="empty" style={{ fontSize: 13, borderRadius: '0 0 16px 16px', margin: 0 }}>
                      {weekFilter === 'this' ? 'No tasks this week' : 'No tasks'}
                    </div>
                  )}
                  <div style={{ display: 'grid', gap: 1 }}>
                    {colTasks.map((t, ti) => {
                      const isLast   = ti === colTasks.length - 1
                      const taskWeek = t.week || ''
                      const isLocked = taskWeek > weekEndStr
                      const isDone   = t.status === 'done'
                      const today    = now.toISOString().slice(0, 10)
                      const isOverdue    = !isDone && !isLocked && t.due && t.due < today
                      const isDueThisWk  = !isDone && !isLocked && t.week && t.week >= weekStartStr && t.week <= weekEndStr
                      let dueFmt = ''
                      if (t.due) {
                        const dt  = new Date(t.due + 'T12:00:00')
                        const day = dt.getDate()
                        dueFmt = `${ordinal(day)} ${dt.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`
                      }
                      return (
                        <div key={t.id} style={{
                          background: isDone ? 'rgba(162,194,2,0.06)' : isLocked ? 'var(--f10)' : '#fff',
                          borderRadius: isLast ? '0 0 16px 16px' : 0,
                          padding: '14px 16px', opacity: isLocked ? 0.5 : 1,
                          borderBottom: isLast ? 'none' : '1px solid var(--f10)',
                        }}>
                          {/* Line 1: checkbox + title */}
                          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: t.detail ? 6 : 0 }}>
                            <button type="button" className={`chk${isDone ? ' done' : ''}`}
                              onClick={() => !isLocked && tick(t.id, t.status)} disabled={isLocked}
                              aria-label={isDone ? 'Mark incomplete' : 'Mark complete'}
                              style={{ marginTop: 2, flexShrink: 0 }} />
                            <b style={{ fontSize: 14, lineHeight: 1.4,
                              textDecoration: isDone ? 'line-through' : 'none',
                              color: isDone ? 'var(--f45)' : isLocked ? 'var(--f65)' : 'inherit' }}>
                              {t.title}
                            </b>
                          </div>
                          {/* Line 2: due date, status badge, owner */}
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginLeft: 36, marginBottom: t.detail ? 6 : 0 }}>
                            {dueFmt && !isLocked && (
                              <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: isOverdue ? 'var(--pink)' : 'var(--f65)', fontWeight: isOverdue ? 700 : 500 }}>
                                Due {dueFmt}
                              </span>
                            )}
                            {isOverdue && <span className="chip" style={{ background: 'var(--pink)', color: '#fff', fontSize: 10, padding: '2px 6px' }}>Overdue</span>}
                            {isDueThisWk && !isOverdue && <span className="chip" style={{ background: 'var(--lime)', color: 'var(--forest)', fontSize: 10, padding: '2px 6px' }}>This week</span>}
                            {isLocked && <span className="chip" style={{ background: 'var(--f25)', color: 'var(--f80)', fontSize: 10, padding: '2px 6px' }}>Locked</span>}
                            {t.owner && <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--f65)', textTransform: 'uppercase' }}>{t.owner}</span>}
                          </div>
                          {/* Line 3: detail */}
                          {t.detail && !isLocked && (
                            <p style={{ marginLeft: 36, marginBottom: 0, fontSize: 13, color: 'var(--f65)', lineHeight: 1.5 }}>{t.detail}</p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ─── SOCIAL ─── */}
      <div className={`view ${tab === 'social' ? 'on' : ''}`}>
        <div className="page">
          <div className="ph" style={{ marginBottom: 'clamp(20px,3vw,32px)' }}>
            <div><h1>Social<span className="dot">.</span></h1></div>
          </div>
          {d.social?.strategy || d.social?.weeks?.length ? (
            <SocialTab strategy={d.social?.strategy || null} weeks={d.social?.weeks || []} reelBank={d.social?.reelBank || []} slug={slug} initialTicks={socialTicks || []} />
          ) : (
            <div className="empty">Your social plan is being built. Check back soon.</div>
          )}
        </div>
      </div>

      {/* ─── SUBMIT ─── */}
      <div className={`view ${tab === 'submit' ? 'on' : ''}`}>
        <div className="page">
          <div className="ph" style={{ marginBottom: 'clamp(20px,3vw,32px)' }}>
            <div>
              <p className="lab">Every Sunday 10am to Monday 1pm (UK time)</p>
              <h1>Submit your weekly review<span className="dot">.</span></h1>
            </div>
          </div>
          {submitted ? (
            <div className="box forest" style={{ padding: 48, textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: 56, color: 'var(--lime)', marginBottom: 16, lineHeight: 1 }}>✓</div>
              <h2 style={{ marginBottom: 8, color: 'var(--sand)' }}>Submitted<span className="dot">.</span></h2>
              <p style={{ opacity: 0.6, color: 'var(--sand)' }}>See you next week.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 20, maxWidth: 720 }}>
              {/* Wrap Up the Week */}
              <div className="box">
                <h3 style={{ marginBottom: 20 }}>Wrap Up the Week<span className="dot">.</span></h3>
                <div style={{ display: 'grid', gap: 16 }}>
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

              {/* How are you feeling */}
              <div className="box">
                <h3 style={{ marginBottom: 20 }}>How are you feeling today<span className="dot">.</span></h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                  {FEELINGS.map(f => (
                    <button key={f.id} type="button"
                      onClick={() => setHowFeeling(f.id)}
                      style={{
                        textAlign: 'left', padding: '16px 18px', borderRadius: 14, cursor: 'pointer',
                        border: `2px solid ${howFeeling === f.id ? 'var(--lime)' : 'var(--f25)'}`,
                        background: howFeeling === f.id ? 'rgba(162,194,2,0.08)' : '#fff',
                        transition: 'all 0.15s',
                      }}>
                      <b style={{ display: 'block', fontSize: 14, marginBottom: 6,
                        color: howFeeling === f.id ? 'var(--forest)' : 'inherit' }}>{f.label}</b>
                      <p style={{ fontSize: 13, color: 'var(--f65)', margin: 0, lineHeight: 1.4 }}>{f.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Your metrics */}
              {dashM.length > 0 && (
                <div className="box">
                  <h3 style={{ marginBottom: 8 }}>Your metrics<span className="dot">.</span></h3>
                  <p style={{ color: 'var(--f65)', fontSize: 14, marginBottom: 20 }}>
                    The numbers you enter must be live — as they stand right now.
                  </p>
                  {/* Big 3 */}
                  {bigMetrics.length > 0 && (
                    <div style={{ marginBottom: 20 }}>
                      <p className="lab" style={{ marginBottom: 12 }}>Your big 3</p>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                        {bigMetrics.map((m: any, mi: number) => (
                          <div key={mi} style={{ background: 'var(--forest)', borderRadius: 14, padding: '16px 14px' }}>
                            <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700,
                              color: 'var(--lime)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>{m.metric}</p>
                            {m.description && <p style={{ fontSize: 12, color: 'rgba(244,239,229,0.6)', marginBottom: 8 }}>{m.description}</p>}
                            {m.target && <p style={{ fontSize: 12, color: 'rgba(244,239,229,0.5)', marginBottom: 10 }}>Target: {m.target}</p>}
                            <input type="number" className="inp"
                              placeholder="Enter number"
                              value={numbers[m.metric] || ''}
                              onChange={e => setNumbers(prev => ({ ...prev, [m.metric]: Number(e.target.value) }))}
                              style={{ background: 'rgba(255,255,255,0.1)', color: 'var(--sand)', border: '1px solid rgba(255,255,255,0.2)' }} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {/* Other metrics */}
                  {otherMetrics.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                      {otherMetrics.map((m: any, mi: number) => (
                        <div key={mi} style={{ background: 'var(--f10)', borderRadius: 12, padding: '14px 12px' }}>
                          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700,
                            color: 'var(--f65)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 4 }}>{m.metric}</p>
                          {m.target && <p style={{ fontSize: 11, color: 'var(--f45)', marginBottom: 8 }}>Target: {m.target}</p>}
                          <input type="number" className="inp"
                            placeholder="Number"
                            value={numbers[m.metric] || ''}
                            onChange={e => setNumbers(prev => ({ ...prev, [m.metric]: Number(e.target.value) }))} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Anything else */}
              <div className="box">
                <h3 style={{ marginBottom: 10 }}>Anything else<span className="dot">.</span></h3>
                <p style={{ color: 'var(--f65)', fontSize: 14, marginBottom: 14 }}>
                  Tell us anything else, ask questions or say where you need help.
                </p>
                <textarea className="inp ta" value={anythingElse} onChange={e => setAnythingElse(e.target.value)}
                  rows={4} placeholder="Questions, blockers, or anything on your mind…" />
              </div>

              <button className="btn lime" onClick={handleSubmit}
                disabled={submitting || !howFeeling}
                style={{ opacity: (submitting || !howFeeling) ? 0.5 : 1, fontSize: 16, padding: '16px 0' }}>
                {submitting ? 'Submitting…' : 'Submit weekly review →'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ─── DASHBOARD ─── */}
      <div className={`view ${tab === 'dashboard' ? 'on' : ''}`}>
        <div className="page" style={{ display: 'grid', gap: 32 }}>
          <div className="ph">
            <h1 style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase' }}>
              Your Business Dashboard<span className="dot">.</span>
            </h1>
          </div>

          {/* WHERE WE ARE RIGHT NOW */}
          <section>
            <h2 style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase', fontSize: 'clamp(16px,2vw,20px)', marginBottom: 8 }}>
              Where we are right now
            </h2>
            {latestCheckin && (
              <p className="lab" style={{ marginBottom: 20 }}>
                Last updated {fmtDateFull(latestCheckin.week_start)}
              </p>
            )}

            {/* Big 3 */}
            {bigMetrics.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
                {bigMetrics.map((m: any, i: number) => {
                  const latest = latestCheckin?.numbers?.[m.metric] ?? null
                  const pctDone = (m.target && latest !== null) ? Math.min(100, Math.round((latest / m.target) * 100)) : null
                  return (
                    <div key={i} className="box forest" style={{ padding: 'clamp(20px,2.5vw,28px)' }}>
                      <p className="lab" style={{ color: 'rgba(244,239,229,0.5)', marginBottom: 8, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{m.metric}</p>
                      {latest !== null
                        ? <strong style={{ display: 'block', fontFamily: 'var(--font-heading)', fontSize: 'clamp(36px,4.5vw,54px)', color: 'var(--lime)', lineHeight: 1, marginBottom: 6 }}>{latest}</strong>
                        : <strong style={{ display: 'block', fontFamily: 'var(--font-heading)', fontSize: 36, color: 'rgba(244,239,229,0.3)', lineHeight: 1, marginBottom: 6 }}>—</strong>
                      }
                      {m.target && <p style={{ color: 'rgba(244,239,229,0.5)', fontSize: 13 }}>Target: {m.target}{pctDone !== null ? ` · ${pctDone}%` : ''}</p>}
                    </div>
                  )
                })}
              </div>
            )}

            {/* Other metrics with rings */}
            {otherMetrics.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 14 }}>
                {otherMetrics.map((m: any, i: number) => {
                  const latest  = latestCheckin?.numbers?.[m.metric] ?? null
                  const pctDone = (m.target && latest !== null) ? Math.min(100, Math.round((latest / m.target) * 100)) : 0
                  const toGo    = (m.target && latest !== null) ? Math.max(0, m.target - latest) : null
                  return (
                    <div key={i} className="box" style={{ textAlign: 'center', padding: '20px 16px' }}>
                      <Ring pct={pctDone} size={80} stroke={8} label="" />
                      <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: 10, marginBottom: 4 }}>{m.metric}</p>
                      {toGo !== null && <p style={{ fontSize: 12, color: 'var(--f65)' }}>{toGo === 0 ? 'Target reached ✓' : `${toGo} to go`}</p>}
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* YOUR PERFORMANCE HISTORY */}
          {dashM.length > 0 && checkins.length > 0 && (
            <section>
              <h2 style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase', fontSize: 'clamp(16px,2vw,20px)', marginBottom: 16 }}>
                Your Performance History
              </h2>
              <div style={{ display: 'grid', gap: 12 }}>
                {dashM.map((m: any, i: number) => {
                  const history = checkins
                    .filter(c => c.numbers?.[m.metric] !== undefined && c.numbers?.[m.metric] !== null)
                    .map(c => ({ date: c.week_start, value: c.numbers[m.metric] }))
                    .sort((a, b) => a.date.localeCompare(b.date))
                  const isExpanded = expandedMetrics.has(m.metric)
                  return (
                    <div key={i} className="box" style={{ padding: 0, overflow: 'hidden' }}>
                      <button type="button"
                        onClick={() => setExpandedMetrics(prev => { const s = new Set(prev); s.has(m.metric) ? s.delete(m.metric) : s.add(m.metric); return s })}
                        style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '16px 20px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
                        <b style={{ fontSize: 15 }}>{m.metric}</b>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--f65)' }}>
                          {history.length} data point{history.length !== 1 ? 's' : ''} {isExpanded ? '↑' : '↓'}
                        </span>
                      </button>
                      {isExpanded && (
                        <div style={{ padding: '0 20px 16px', borderTop: '1px solid var(--f10)' }}>
                          {history.length === 0
                            ? <p className="muted" style={{ fontSize: 14, paddingTop: 12 }}>No data recorded yet.</p>
                            : (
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
              <h2 style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase', fontSize: 'clamp(16px,2vw,20px)', marginBottom: 16 }}>
                Previous Weekly Reports
              </h2>
              <div style={{ display: 'grid', gap: 12 }}>
                {checkins.map(c => {
                  const isExpanded = expandedReports.has(c.id)
                  return (
                    <div key={c.id} className="box" style={{ padding: 0, overflow: 'hidden' }}>
                      <button type="button"
                        onClick={() => setExpandedReports(prev => { const s = new Set(prev); s.has(c.id) ? s.delete(c.id) : s.add(c.id); return s })}
                        style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '16px 20px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                          <b style={{ fontSize: 15 }}>Week of {fmtDateFull(c.week_start)}</b>
                          <div style={{ display: 'flex', gap: 2 }}>
                            {Array.from({ length: c.rating }).map((_, i) => <span key={i} style={{ color: 'var(--lime)', fontSize: 12 }}>★</span>)}
                          </div>
                        </div>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--f65)' }}>{isExpanded ? '↑' : '↓'}</span>
                      </button>
                      {isExpanded && (
                        <div style={{ padding: '0 20px 20px', borderTop: '1px solid var(--f10)' }}>
                          {c.wins && (
                            <div style={{ marginTop: 16 }}>
                              <p className="lab" style={{ marginBottom: 6 }}>Wins</p>
                              <p style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{c.wins}</p>
                            </div>
                          )}
                          {c.challenges && (
                            <div style={{ marginTop: 14 }}>
                              <p className="lab" style={{ marginBottom: 6 }}>Challenges</p>
                              <p style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{c.challenges}</p>
                            </div>
                          )}
                          {c.numbers && Object.keys(c.numbers).length > 0 && (
                            <div style={{ marginTop: 14 }}>
                              <p className="lab" style={{ marginBottom: 10 }}>Numbers</p>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                                {Object.entries(c.numbers).map(([k, v]) => (
                                  <div key={k} style={{ background: 'var(--f10)', borderRadius: 10, padding: '8px 14px' }}>
                                    <p style={{ fontSize: 11, color: 'var(--f65)', marginBottom: 2 }}>{k}</p>
                                    <strong style={{ fontSize: 20 }}>{v as any}</strong>
                                  </div>
                                ))}
                              </div>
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

          {checkins.length === 0 && (
            <div className="empty">No weekly reviews submitted yet.</div>
          )}
        </div>
      </div>

      <footer style={{ padding: 'clamp(20px,3vw,32px) max(5vw,18px)', borderTop: '1px solid var(--f10)', display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--f65)' }}>
        <span>{d.programme} · {d.client?.name} · {d.period?.label}</span>
        <span>Built with Cactus Collective</span>
      </footer>
    </>
  )
}
