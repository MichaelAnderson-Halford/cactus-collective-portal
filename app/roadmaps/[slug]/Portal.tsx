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

export default function Portal({ data, tasks, checkins, slug, socialTicks }: {
  data: any; tasks: Task[]; checkins: Checkin[]; slug: string
  socialTicks?: { item_type: 'post' | 'reel'; item_id: string; done: boolean }[]
}) {
  const [tab,         setTab]         = useState('home')
  const [taskList,    setTaskList]    = useState<Task[]>(tasks)
  const [weekFilter,  setWeekFilter]  = useState('this')
  const [monthSel,    setMonthSel]    = useState(0)
  const [projectSel,  setProjectSel]  = useState(0)
  const [formulaSel,  setFormulaSel]  = useState(0)
  const [rating,      setRating]      = useState(0)
  const [wins,        setWins]        = useState('')
  const [challenges,  setChallenges]  = useState('')
  const [numbers,     setNumbers]     = useState<Record<string,number>>({})
  const [submitting,  setSubmitting]  = useState(false)
  const [submitted,   setSubmitted]   = useState(false)
  const [now,         setNow]         = useState(new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const d           = data || {}
  const rhythm      = d.rhythm     || []
  const projects    = d.projects   || []
  const formula     = d.visibility?.formula  || []
  const channels    = d.visibility?.channels || []
  const cadence     = d.cadence    || []
  const keyDates    = d.keyDates   || []
  const kpiNums     = d.numbers    || []
  const dashM       = d.dashboard?.metrics   || []
  const socialWeeks = d.social?.weeks        || []

  const weekStart = new Date(now)
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7))
  const weekStartStr = weekStart.toISOString().slice(0, 10)
  const weekEnd = new Date(weekStart); weekEnd.setDate(weekEnd.getDate() + 6)
  const weekEndStr = weekEnd.toISOString().slice(0, 10)

  const thisWeekTasks = taskList.filter(t => t.week && t.week >= weekStartStr && t.week <= weekEndStr)
  const filteredTasks = weekFilter === 'this' ? thisWeekTasks : taskList
  const done          = taskList.filter(t => t.status === 'done').length
  const pct           = taskList.length ? Math.round((done / taskList.length) * 100) : 0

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

  function getWindowStatus() {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London', weekday: 'short',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now)
    const p = Object.fromEntries(parts.map(x => [x.type, x.value]))
    const wd = p.weekday, h = +p.hour
    let windowOpen = false
    if (wd === 'Sun' && h >= 10) windowOpen = true
    if (wd === 'Mon' && h < 13)  windowOpen = true
    const nextSunDate = new Date(now)
    while (nextSunDate.getDay() !== 0) nextSunDate.setDate(nextSunDate.getDate() + 1)
    return { windowOpen, nextSun: nextSunDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) }
  }
  const { windowOpen, nextSun } = getWindowStatus()
  const thisWeekCheckin = checkins.find(c => c.week_start >= weekStartStr && c.week_start <= weekEndStr)

  async function tick(taskId: string, current: string) {
    const next = current === 'done' ? 'pending' : 'done'
    setTaskList(prev => prev.map(t => t.id === taskId ? { ...t, status: next } : t))
    await toggleTaskStatus(slug, taskId, next)
  }

  async function handleCheckin() {
    setSubmitting(true)
    await submitWeeklyCheckin(slug, weekStartStr, { rating, wins, challenges, numbers })
    setSubmitting(false)
    setSubmitted(true)
  }

  const heroPhoto  = d.hero?.photo  ? `/img/${d.hero.photo}`  : null
  const heroCutout = d.hero?.cutout ? `/img/${d.hero.cutout}` : null

  const tabs = [
    { id: 'home',     label: 'Home',     icon: '⌂' },
    { id: 'roadmap',  label: 'Roadmap',  icon: '→' },
    { id: 'tasks',    label: 'Tasks',    icon: '✓' },
    { id: 'social',   label: 'Social',   icon: '◎' },
    { id: 'weekly',   label: 'Weekly',   icon: '⬡' },
    { id: 'progress', label: 'Progress', icon: '◔' },
  ]

  function stageClass(s: string) {
    const map: Record<string, string> = { Seen: 's-seen', Heard: 's-heard', Trusted: 's-trusted', Chosen: 's-chosen' }
    return `stage ${map[s] || 's-seen'}`
  }

  return (
    <>
      <header className="nav">
        <img src="/img/logo.png" alt="Cactus Creative" height={40} />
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

      {/* HOME */}
      <div className={`view ${tab === 'home' ? 'on' : ''}`}>
        <div className="band forest">
          <div className="wrap">
            <div className="hero">
              <div>
                <p className="lab" style={{ color: 'var(--lime)', marginBottom: 18 }}>{d.programme}</p>
                <h1 id="h-title">{d.hero?.title || `${d.client?.first}, let's get to work`}<span className="dot">.</span></h1>
                <div id="h-badge" className="badge">Your 90 day roadmap<span className="dot">.</span></div>
                {d.northStar && <p id="h-prog" className="intro">{d.northStar}</p>}
                {(d.period?.label || d.meta?.length) && (
                  <div id="h-range" className="pills">
                    {d.period?.label && <span className="pill">{d.period.label}</span>}
                    {(d.meta || []).map((m: string, i: number) => <span key={i} className="pill on">{m}</span>)}
                  </div>
                )}
              </div>
              {heroPhoto && (
                <div className="arch photo pop">
                  <div className="ring" aria-hidden="true" />
                  <img id="h-photo" src={heroPhoto} alt={d.hero?.photoAlt || d.client?.name || ''} />
                  {heroCutout && <img className="fg" src={heroCutout} alt="" aria-hidden="true" />}
                  <span className="sticker a">Built for you</span>
                  <span className="sticker b">Ready to grow</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="page">
          <div className={`cd ${windowOpen && !thisWeekCheckin ? 'open' : windowOpen && thisWeekCheckin ? 'done' : 'closed'}`}>
            <div>
              <p className="lab">{windowOpen ? (thisWeekCheckin ? `Week ending ${weekEndStr}` : 'Open now · closes Monday 1pm UK') : 'Your next weekly dashboard'}</p>
              <p className="big">{windowOpen && thisWeekCheckin ? 'Weekly dashboard in. Nice work.' : windowOpen ? 'Your weekly dashboard is due.' : `Opens Sunday ${nextSun}, 10am.`}</p>
              {windowOpen && !thisWeekCheckin && <p>Fill it in between Sunday 10am and Monday 1pm. It takes about five minutes.</p>}
            </div>
            {windowOpen && !thisWeekCheckin && <button className="btn" onClick={() => setTab('weekly')}>Fill in now</button>}
          </div>

          {(() => {
            const next = keyDates.find((k: any) => k.big && daysUntil(k.date) > 0) || keyDates.find((k: any) => daysUntil(k.date) > 0)
            if (!next) return null
            const days = daysUntil((next as any).date)
            return (
              <div className="cd limeb" style={{ marginBottom: 'clamp(16px,2vw,22px)' }}>
                <div>
                  <p className="lab">Your next big moment</p>
                  <strong className="big" style={{ fontSize: 'clamp(44px,5vw,64px)' }}>{days}</strong>
                  <p>{days === 1 ? 'day' : 'days'} until {(next as any).title}</p>
                </div>
              </div>
            )
          })()}

          {kpiNums.length > 0 && (
            <div className="kband g" style={{ marginBottom: 'clamp(12px,1.6vw,18px)' }}>
              {kpiNums.slice(0, 3).map((n: any, i: number) => (
                <div key={i} className="kc">
                  <strong>{n.value}</strong>
                  <span>{n.label}</span>
                  {n.by && <p className="lab" style={{ marginTop: 4 }}>{n.by}</p>}
                </div>
              ))}
            </div>
          )}

          <div className="box">
            <div className="boxh">
              <h2>This week<span className="dot">.</span></h2>
              <button className="btn ghost sm" onClick={() => setTab('tasks')}>All tasks</button>
            </div>
            {thisWeekTasks.length === 0
              ? <p className="muted">Nothing scheduled this week — check the Tasks tab.</p>
              : (
                <div className="tlist">
                  {thisWeekTasks.slice(0, 8).map(t => (
                    <label key={t.id} className="task" style={{ cursor: 'pointer' }}>
                      <button className={`chk${t.status === 'done' ? ' done' : ''}`} onClick={() => tick(t.id, t.status)}
                        aria-label={t.status === 'done' ? 'Mark incomplete' : 'Mark complete'} type="button" />
                      <div>
                        <div className="tt" style={{ textDecoration: t.status === 'done' ? 'line-through' : 'none', color: t.status === 'done' ? 'var(--f45)' : undefined }}>{t.title}</div>
                        {t.detail && <div className="td">{t.detail}</div>}
                      </div>
                    </label>
                  ))}
                </div>
              )}
          </div>

          {d.northStar && (
            <div className="sfocus" style={{ marginTop: 0 }}>
              <p className="lab">North star</p>
              <p className="big">{d.northStar}<span className="dot">.</span></p>
            </div>
          )}
        </div>
      </div>

      {/* ROADMAP */}
      <div className={`view ${tab === 'roadmap' ? 'on' : ''}`}>
        <div className="page" style={{ display: 'grid', gap: 'clamp(32px,4vw,56px)' }}>
          {d.why && (
            <section className="box forest" style={{ padding: 'clamp(24px,3vw,40px)' }}>
              <p className="lab" style={{ color: 'var(--lime)', marginBottom: 16 }}>Why this matters</p>
              <h2 style={{ marginBottom: 20 }}>&ldquo;{d.why.quote}&rdquo;</h2>
              <p className="intro">{d.why.because}</p>
            </section>
          )}

          {keyDates.length > 0 && (
            <section>
              <div className="ph"><h2>The road there<span className="dot">.</span></h2></div>
              <div className="g">
                {keyDates.map((kd: any, i: number) => {
                  const days = daysUntil(kd.date)
                  const tag  = days > 1 ? `In ${days} days` : days === 1 ? 'Tomorrow' : days === 0 ? 'Today' : 'Done'
                  const past = days < 0
                  return (
                    <div key={i} className={`mitem${kd.big ? ' forest' : ''}`} style={{ opacity: past ? 0.7 : 1 }}>
                      <span className="lab" style={{ color: kd.big ? 'var(--lime)' : past ? 'var(--f45)' : 'var(--f65)', fontSize: 'clamp(18px,2vw,24px)', fontFamily: 'var(--font-heading)', textTransform: 'uppercase' }}>{kd.label}</span>
                      <div>
                        <b style={{ fontSize: 15 }}>{kd.title}</b>
                        <span className="chip st-proposed" style={{ marginLeft: 10 }}>{tag}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {rhythm.length > 0 && (
            <section>
              <h2 style={{ marginBottom: 20 }}>Month by month<span className="dot">.</span></h2>
              <div className="mtabs">
                {rhythm.map((r: any, i: number) => (
                  <button key={i} className="mtab" aria-selected={monthSel === i} onClick={() => setMonthSel(i)}>
                    {i === curMonthIdx && <span className="here">You are here</span>}
                    <b>{r.month}</b>
                    <small>{r.focus}</small>
                  </button>
                ))}
              </div>
              <div className="mpanel">
                <div>
                  <p className="lab">Month {monthSel + 1} of {rhythm.length}</p>
                  <p className="big">{rhythm[monthSel]?.month}<span className="dot">.</span></p>
                  <p className="intro" style={{ marginBottom: 20 }}>{rhythm[monthSel]?.focus}</p>
                  <div className="mnav">
                    <button onClick={() => setMonthSel(m => Math.max(0, m - 1))} disabled={monthSel === 0}>&#8592; Previous</button>
                    <button onClick={() => setMonthSel(m => Math.min(rhythm.length - 1, m + 1))} disabled={monthSel === rhythm.length - 1}>Next &#8594;</button>
                  </div>
                </div>
                <div className="mitems">
                  {projects.map((p: any, i: number) => (
                    <div key={i} className="mitem">
                      <ProjectIcon i={i} />
                      <div><span>{p.title}</span><b>{p.months?.[monthSel] || '—'}</b></div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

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

          {formula.length > 0 && (
            <section className="forest" style={{ borderRadius: 24, padding: 'clamp(22px,3vw,36px)' }}>
              <div className="ph"><h2>How you get clients<span className="dot">.</span></h2></div>
              <div className="ftabs">
                {formula.map((f: any, i: number) => (
                  <button key={i} className="ftab" aria-selected={formulaSel === i} onClick={() => setFormulaSel(i)}>
                    {f.stage}
                    <small>{{ Seen: 'Get found', Heard: 'Get understood', Trusted: 'Get believed', Chosen: 'Get picked' }[f.stage as string] || ''}</small>
                  </button>
                ))}
              </div>
              {formula[formulaSel] && (
                <div className="fpanel">
                  <div>
                    <p className="lab">{formula[formulaSel].stage}</p>
                    <p className="big">{formula[formulaSel].title}<span className="dot">.</span></p>
                    <p>{formula[formulaSel].body}</p>
                  </div>
                  <div className="target">
                    <p className="lab">Your weekly action</p>
                    <b style={{ fontSize: 17, lineHeight: 1.35 }}>{formula[formulaSel].measure}</b>
                    {formula[formulaSel].target ? <strong>{formula[formulaSel].target}</strong> : <span className="chip st-confirm">To confirm</span>}
                  </div>
                </div>
              )}
            </section>
          )}

          {(d.now || d.then) && (
            <section className="g g-2">
              {d.now && (
                <div className="box" style={{ border: '2px dashed var(--f25)', transform: 'rotate(-1.5deg)' }}>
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
              {d.then && (
                <div className="box forest" style={{ transform: 'rotate(1.5deg)' }}>
                  <p className="lab" style={{ marginBottom: 14 }}>Where you&apos;re going</p>
                  <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 12 }}>
                    {d.then.map((item: string, i: number) => (
                      <li key={i} className="task" style={{ background: 'transparent', padding: 0 }}>
                        <span style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--lime)', color: 'var(--forest)', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>✓</span>
                        <span style={{ fontSize: 15.5, opacity: 0.9 }}>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {cadence.length > 0 && (
            <section>
              <h2 style={{ marginBottom: 20 }}>How we work together<span className="dot">.</span></h2>
              <div className="cad">
                {cadence.map((c: any, i: number) => (
                  <div key={i} className="card">
                    <span className="freq">{c.when.slice(0, 1)}</span>
                    <p className="lab">{c.when}</p>
                    <ul>{c.items.map((item: string, j: number) => <li key={j}>{item}</li>)}</ul>
                    {c.note && <small className="muted">{c.note}</small>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {d.note && (
            <section>
              <div className="letter" style={{ maxWidth: 760, margin: '0 auto' }}>
                <p>{d.note.greeting}</p>
                {d.note.body?.map((para: string, i: number) => <p key={i} style={{ color: 'var(--f80)' }}>{para}</p>)}
                <div style={{ borderTop: '1px solid var(--f10)', paddingTop: 20, marginTop: 8 }}>
                  <div className="sig">{d.note.signoff}</div>
                  <div className="who muted">{d.note.role}</div>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* TASKS */}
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
          <pre style={{fontSize:10,background:'#eee',padding:8,borderRadius:6,overflow:'auto'}}>{JSON.stringify({projectsCount:projects.length,tasksCount:taskList.length,firstProject:projects[0],firstTask:taskList[0] ? {project:taskList[0].project,id:taskList[0].id} : null},null,2)}</pre>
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
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12 }}>
                    <span className={`k${colIdx === 1 ? ' k2' : colIdx === 2 ? ' k3' : ''}`} style={{ width: 36, height: 36, fontSize: 13 }}>{pad(projNum)}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b style={{ fontSize: 14, lineHeight: 1.3, display: 'block' }}>{p.title}</b>
                      <small className="muted">{colDone} of {colTasks.length} done</small>
                    </div>
                  </div>
                  <div className="bar" style={{ marginBottom: 14 }}><span style={{ width: `${colPct}%` }} /></div>
                  {colTasks.length === 0 && <div className="empty" style={{ fontSize: 13 }}>{weekFilter === 'this' ? 'No tasks this week' : 'No tasks'}</div>}
                  <div style={{ display: 'grid', gap: 8 }}>
                    {colTasks.map(t => {
                      const taskWeek = t.week || ''
                      const isLocked = taskWeek > weekEndStr
                      const isDone   = t.status === 'done'
                      let dueFmt = ''
                      if (t.due) {
                        const d = new Date(t.due + 'T12:00:00')
                        const day = d.getDate()
                        const suffix = day === 1 || day === 21 || day === 31 ? 'st' : day === 2 || day === 22 ? 'nd' : day === 3 || day === 23 ? 'rd' : 'th'
                        dueFmt = `${day}${suffix} ${d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`
                      }
                      const today = now.toISOString().slice(0, 10)
                      const isOverdue   = !isDone && !isLocked && t.due && t.due < today
                      const isDueThisWk = !isDone && !isLocked && t.week && t.week >= weekStartStr && t.week <= weekEndStr
                      return (
                        <div key={t.id} style={{ background: isLocked ? 'var(--f10)' : isDone ? 'rgba(162,194,2,0.08)' : '#fff', borderRadius: 14, padding: '14px 16px', opacity: isLocked ? 0.55 : 1, border: isLocked ? '1px solid var(--f25)' : '1px solid transparent' }}>
                          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                            <button type="button" className={`chk${isDone ? ' done' : ''}`} onClick={() => !isLocked && tick(t.id, t.status)} disabled={isLocked}
                              aria-label={isDone ? 'Mark incomplete' : 'Mark complete'} style={{ marginTop: 2, flexShrink: 0 }} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div className="tt" style={{ textDecoration: isDone ? 'line-through' : 'none', color: isDone ? 'var(--f45)' : isLocked ? 'var(--f65)' : undefined, marginBottom: 4 }}>{t.title}</div>
                              {t.detail && !isLocked && <div className="td" style={{ marginBottom: 6 }}>{t.detail}</div>}
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6, alignItems: 'center' }}>
                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '3px 7px', borderRadius: 6, background: projColour.bg, color: projColour.text, border: (projColour as any).border || 'none', flexShrink: 0 }}>P{projNum}</span>
                                {t.owner && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 500, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--f65)', flexShrink: 0 }}>{t.owner}</span>}
                                {dueFmt && !isLocked && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: isOverdue ? 'var(--pink)' : 'var(--f65)', fontWeight: isOverdue ? 700 : 500, flexShrink: 0 }}>Due {dueFmt}</span>}
                                {isLocked && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', background: 'var(--f25)', color: 'var(--f80)', padding: '3px 7px', borderRadius: 6 }}>Locked</span>}
                                {isOverdue && !isDone && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, background: 'var(--pink)', color: '#fff', padding: '3px 7px', borderRadius: 6 }}>Overdue</span>}
                                {isDueThisWk && !isOverdue && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, background: 'var(--lime)', color: 'var(--forest)', padding: '3px 7px', borderRadius: 6 }}>This week</span>}
                              </div>
                            </div>
                          </div>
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

      {/* SOCIAL */}
      <div className={`view ${tab === 'social' ? 'on' : ''}`}>
        <div className="page">
          <div className="ph" style={{ marginBottom: 'clamp(20px,3vw,32px)' }}>
            <div><p className="lab">Be seen. Be heard.</p><h1>Social media<span className="dot">.</span></h1></div>
          </div>
          {d.social?.strategy || d.social?.weeks?.length ? (
            <SocialTab strategy={d.social?.strategy || null} weeks={d.social?.weeks || []} reelBank={d.social?.reelBank || []} slug={slug} initialTicks={socialTicks || []} />
          ) : (
            <div className="empty">Your social plan is being built. Check back soon.</div>
          )}
        </div>
      </div>

      {/* WEEKLY */}
      <div className={`view ${tab === 'weekly' ? 'on' : ''}`}>
        <div className="page">
          <div className="ph" style={{ marginBottom: 'clamp(20px,3vw,32px)' }}>
            <div><p className="lab">Every Sunday 10am to Monday 1pm (UK time)</p><h1>Your weekly dashboard<span className="dot">.</span></h1></div>
          </div>
          <div className="g g-hm">
            <div className="g">
              {submitted ? (
                <div className="box forest" style={{ padding: 48, textAlign: 'center' as const }}>
                  <div style={{ fontFamily: 'var(--font-heading)', fontSize: 56, color: 'var(--lime)', marginBottom: 16, lineHeight: 1 }}>✓</div>
                  <h2 style={{ marginBottom: 8 }}>Saved<span className="dot">.</span></h2>
                  <p style={{ opacity: 0.6 }}>See you next week.</p>
                </div>
              ) : (
                <>
                  <div className="box">
                    <p style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>How was your week?</p>
                    <div style={{ display: 'flex', gap: 10 }}>
                      {[1,2,3,4,5].map(n => (
                        <button key={n} onClick={() => setRating(n)} type="button" className="pill2" aria-pressed={rating >= n}
                          style={{ width: 48, height: 48, borderRadius: '50%', padding: 0, fontSize: 22, border: `2px solid ${rating >= n ? 'var(--lime)' : 'var(--f25)'}`, background: rating >= n ? 'var(--lime)' : '#fff', color: rating >= n ? 'var(--forest)' : 'var(--f25)' }}>★</button>
                      ))}
                    </div>
                  </div>
                  <div className="box">
                    <div className="field">
                      <label className="lab">Wins this week</label>
                      <textarea className="inp ta" value={wins} onChange={e => setWins(e.target.value)} rows={3} placeholder="What went well?" />
                    </div>
                  </div>
                  <div className="box">
                    <div className="field">
                      <label className="lab">Challenges</label>
                      <textarea className="inp ta" value={challenges} onChange={e => setChallenges(e.target.value)} rows={3} placeholder="What was tough?" />
                    </div>
                  </div>
                  {dashM.length > 0 && (
                    <div className="box">
                      <p style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>This week&apos;s numbers</p>
                      <div className="form">
                        {dashM.map((m: any, mi: number) => (
                          <div key={mi} className="field">
                            <label className="lab">{m.metric}{m.target ? ` — target: ${m.target}` : ''}</label>
                            <input type="number" className="inp" placeholder="Enter number" value={numbers[m.metric] || ''} onChange={e => setNumbers(prev => ({ ...prev, [m.metric]: Number(e.target.value) }))} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <button className="btn lime" onClick={handleCheckin} disabled={submitting || rating === 0} style={{ opacity: (submitting || rating === 0) ? 0.5 : 1 }}>
                    {submitting ? 'Saving…' : 'Submit check-in'}
                  </button>
                </>
              )}
            </div>
            <div className="box">
              <h3 style={{ marginBottom: 16 }}>Your weekly dashboards<span className="dot">.</span></h3>
              <div className="g">
                {checkins.length === 0 && <p className="muted">No check-ins yet.</p>}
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

      {/* PROGRESS */}
      <div className={`view ${tab === 'progress' ? 'on' : ''}`}>
        <div className="page" style={{ display: 'grid', gap: 28 }}>
          <div className="ph"><h1>Progress<span className="dot">.</span></h1></div>
          {kpiNums.length > 0 && (
            <div className="g">
              {kpiNums.map((n: any, i: number) => (
                <div key={i} className="box forest" style={{ padding: 'clamp(22px,2.5vw,30px)' }}>
                  <div className="boxh">
                    <p className="lab">{n.label}</p>
                    {n.by && <p className="lab" style={{ color: 'rgba(244,239,229,0.5)' }}>{n.by}</p>}
                  </div>
                  <strong style={{ display: 'block', fontFamily: 'var(--font-heading)', fontSize: 'clamp(36px,4.5vw,54px)', color: 'var(--lime)', lineHeight: 1, marginBottom: 6 }}>{n.value}</strong>
                </div>
              ))}
            </div>
          )}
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
