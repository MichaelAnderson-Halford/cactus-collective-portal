'use client'

import { useState, useCallback } from 'react'
import { toggleSocialTick } from '@/lib/actions/social'

type Tick = { item_type: 'post' | 'reel'; item_id: string; done: boolean }

type Post = {
  day?: string; date?: string; dateLabel?: string; dateNote?: string
  rest?: boolean; time?: string; job?: string; format?: string
  angle?: string; prompts?: string[]; hookFormula?: string
  hookDirection?: string; cta?: string
  // CSV-imported posts use caption + type instead of the full JSON format
  caption?: string; type?: string
}

type Week = {
  week: string | number
  start?: string
  dates?: { from: string; to: string; label: string }
  phase?: string; pillar?: string; focus?: string; thread?: string
  servesProject?: number; caseStudy?: boolean
  posts: Post[]
}

type Reel = {
  id: string; title: string; job: string; format: string; length: string
  project: number; pillar: string; linkedWeek: string
  suggestedDate: string; dateLabel: string
  idea: string; hookFormula: string; hookDirection: string
  prompts: string[]; shots: string[]; onScreenText: string; cta: string
  scaffold: {
    hook: string; onScreen: string; stake: string
    body: string[]; payoff: string; ask: string; loop: string; wordTarget: string
  }
}

type ReelMonth = { month: string; theme: string; reels: Reel[] }

function ukNow() {
  const now = new Date()
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now)
  const p = Object.fromEntries(parts.map(x => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}`
}

function ukWeekBounds() {
  const today = ukNow()
  const d = new Date(today + 'T12:00:00')
  const dow = (d.getDay() + 6) % 7
  const mon = new Date(d); mon.setDate(d.getDate() - dow)
  const sun = new Date(mon); sun.setDate(mon.getDate() + 6)
  const fmt = (x: Date) => x.toISOString().slice(0, 10)
  return { weekStart: fmt(mon), weekEnd: fmt(sun) }
}

function scriptWithHighlights(text: string) {
  const parts = text.split(/(\[[^\]]+\])/g)
  return (
    <>
      {parts.map((p, i) =>
        /^\[.+\]$/.test(p)
          ? <mark key={i} style={{ background: 'var(--lime)', color: 'var(--forest)', borderRadius: 3, padding: '0 3px' }}>{p}</mark>
          : <span key={i}>{p}</span>
      )}
    </>
  )
}

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text).catch(() => {})
}

export default function SocialTab({
  strategy, weeks, reelBank, slug, initialTicks,
}: {
  strategy: any; weeks: Week[]; reelBank: ReelMonth[]; slug: string; initialTicks: Tick[]
}) {
  const today = ukNow()
  const { weekStart, weekEnd } = ukWeekBounds()

  const initMap: Record<string, boolean> = {}
  initialTicks.forEach(t => { initMap[`${t.item_type}:${t.item_id}`] = t.done })
  const [ticks, setTicks] = useState<Record<string, boolean>>(initMap)
  const [saving, setSaving] = useState<Record<string, boolean>>({})
  const [error, setError]  = useState<Record<string, boolean>>({})

  async function tick(type: 'post' | 'reel', id: string) {
    const key  = `${type}:${id}`
    const prev = !!ticks[key]
    const next = !prev
    setTicks(t => ({ ...t, [key]: next }))
    setSaving(s => ({ ...s, [key]: true }))
    setError(e => ({ ...e, [key]: false }))
    try {
      await toggleSocialTick(slug, type, id, next)
    } catch {
      setTicks(t => ({ ...t, [key]: prev }))
      setError(e => ({ ...e, [key]: true }))
    } finally {
      setSaving(s => ({ ...s, [key]: false }))
    }
  }

  const isDone = (type: 'post' | 'reel', id: string) => !!ticks[`${type}:${id}`]

  // `week` can be a date string (YYYY-MM-DD) or a week number (from CSV import)
  // `start` is always a date string when available; use that for grouping
  function weekKey(w: any): string {
    const s = w.start || w.week
    if (typeof s === 'string' && s.match(/^\d{4}-\d{2}-\d{2}/)) return s.slice(0, 7)
    return 'all'
  }

  const monthsSet = Array.from(new Set(weeks.map(weekKey))).sort()
  const currentMonth = today.slice(0, 7)
  const initMonth = monthsSet.includes(currentMonth) ? currentMonth : (monthsSet[0] || currentMonth)
  const [selMonth, setSelMonth] = useState(initMonth)

  const monthWeeks  = weeks.filter(w => weekKey(w) === selMonth)
  const monthReels  = reelBank.find(r => r.month === selMonth)
  const [expandedWeeks, setExpandedWeeks] = useState<Set<string>>(new Set())
  function toggleWeek(wk: string) { setExpandedWeeks(prev => { const s = new Set(prev); s.has(wk) ? s.delete(wk) : s.add(wk); return s }) }

  function monthCounts(m: string) {
    const mw = weeks.filter(w => weekKey(w) === m)
    const posts = mw.flatMap(w => w.posts.filter(p => !p.rest))
    const done  = posts.filter(p => isDone('post', `${p.date}-${p.day}`)).length
    return { done, total: posts.length }
  }

  function reelCounts(m: string) {
    const mr   = reelBank.find(r => r.month === m)
    const done = (mr?.reels || []).filter(r => isDone('reel', r.id)).length
    return { done, total: mr?.reels.length || 0 }
  }

  function monthLabel(ym: string) {
    const [y, mo] = ym.split('-')
    return new Date(+y, +mo - 1, 1).toLocaleDateString('en-GB', { month: 'short' })
  }

  function postState(p: Post): 'today' | 'done' | 'missed' | 'upcoming' {
    if (isDone('post', `${p.date}-${p.day}`)) return 'done'
    if (!p.date) return 'upcoming'
    if (p.date === today) return 'today'
    if (p.date < today)   return 'missed'
    return 'upcoming'
  }

  function weekNo(w: Week) {
    const all = [...weeks].sort((a, b) => String(a.week || a.start || '').localeCompare(String(b.week || b.start || '')))
    return all.findIndex(x => x.week === w.week) + 1
  }

  return (
    <div style={{ display: 'grid', gap: 32 }}>
      {/* Plan — always visible, no toggle, plan summary paragraph removed */}
      {strategy && (
        <div className="box">
          <h3 style={{ margin: '0 0 18px' }}>Your plan and what social does for you</h3>
          {/* Goal, Audience, Voice — horizontal row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: strategy.pillars?.length || strategy.mechanism ? 18 : 0 }}>
            {strategy.goal     && <div style={{ background: 'var(--f10)', borderRadius: 10, padding: '12px 14px' }}><p className="lab" style={{ marginBottom: 4 }}>Goal</p><p style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>{strategy.goal}</p></div>}
            {strategy.audience && <div style={{ background: 'var(--f10)', borderRadius: 10, padding: '12px 14px' }}><p className="lab" style={{ marginBottom: 4 }}>Audience</p><p style={{ margin: 0, fontSize: 14 }}>{strategy.audience}</p></div>}
            {strategy.voice    && <div style={{ background: 'var(--f10)', borderRadius: 10, padding: '12px 14px' }}><p className="lab" style={{ marginBottom: 4 }}>Voice</p><p style={{ margin: 0, fontSize: 14 }}>{strategy.voice}</p></div>}
          </div>
          {strategy.mechanism && <div style={{ marginBottom: strategy.pillars?.length ? 16 : 0 }}><p className="lab" style={{ marginBottom: 4 }}>Method</p><p style={{ fontWeight: 600, margin: 0 }}>{strategy.mechanism}</p></div>}
          {strategy.pillars?.length > 0 && (
            <div>
              <p className="lab" style={{ marginBottom: 10 }}>Content pillars</p>
              <div className="pillars">
                {strategy.pillars.map((p: any, i: number) => (
                  <div key={i} className="pillar"><span className="pn">{String(i + 1).padStart(2, '0')}</span><b>{p.name}</b><p>{p.desc}</p></div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div>
        <div className="mtabs">
          {monthsSet.map(m => {
            const pc = monthCounts(m)
            const rc = reelCounts(m)
            const isNow = m === currentMonth
            return (
              <button key={m} className="mtab" aria-selected={selMonth === m} onClick={() => setSelMonth(m)}>
                {isNow && <span className="here">This month</span>}
                <b>{monthLabel(m)}</b>
                <small>{pc.done}/{pc.total} posts · {rc.done}/{rc.total} reels</small>
              </button>
            )
          })}
        </div>

        {(() => {
          const pc = monthCounts(selMonth)
          const rc = reelCounts(selMonth)
          const theme = reelBank.find(r => r.month === selMonth)?.theme
          return (
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', gap: 16, alignItems: 'baseline', flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0 }}>
                  {new Date(selMonth + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
                  <span className="dot">.</span>
                </h2>
                <span className="lab">{pc.done} of {pc.total} posts · {rc.done} of {rc.total} reels</span>
              </div>
              {theme && <p style={{ margin: '6px 0 0', color: 'var(--f80)', fontSize: 17 }}>{theme}</p>}
            </div>
          )
        })()}

        {/* YOUR STATIC CONTENT PROMPTS */}
        {monthWeeks.length > 0 && <h2 style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase', fontSize: 'clamp(17px,2vw,21px)', margin: '0 0 16px' }}>Your Static Content Prompts<span className="dot">.</span></h2>}

        <div style={{ display: 'grid', gap: 10, marginBottom: 40 }}>
          {monthWeeks.map(w => {
            const wKey = String(w.week)
            const isThisWeek = wKey >= weekStart && wKey <= weekEnd
            const wPosts  = w.posts.filter(p => !p.rest)
            const wDone   = wPosts.filter(p => isDone('post', `${p.date}-${p.day}`)).length
            const isExpanded = expandedWeeks.has(wKey)
            return (
              <div key={wKey} className="box" style={{ padding: 0, overflow: 'hidden' }}>
                {/* Week header — click to expand/collapse, starts collapsed */}
                <button type="button" onClick={() => toggleWeek(wKey)} style={{ width: '100%', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', padding: '14px 18px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
                  <h3 style={{ margin: 0, fontSize: 'clamp(15px,1.6vw,18px)' }}>Week {weekNo(w)} · {w.dates?.label || w.focus || wKey}</h3>
                  {isThisWeek && <span className="chip st-agreed">This week</span>}
                  <span className="lab" style={{ marginLeft: 'auto' }}>{wDone} of {wPosts.length} posted</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--f65)' }}>{isExpanded ? '↑' : '↓'}</span>
                </button>
                {isExpanded && (
                <div style={{ padding: '0 18px 18px', borderTop: '1px solid var(--f10)' }}>
                {w.focus && <p style={{ fontWeight: 700, fontSize: 17, margin: '12px 0 4px' }}>{w.focus}</p>}
                {w.thread && <p style={{ color: 'var(--f80)', margin: '0 0 16px' }}>{w.thread}</p>}

                <div style={{ display: 'grid', gap: 12 }}>
                  {(w.posts || []).map((p, pi) => {
                    const pid   = `${p.date || pi}-${p.day || pi}`
                    const state = p.rest ? 'rest' : postState(p)
                    const done  = isDone('post', pid)
                    const isSav = !!saving[`post:${pid}`]
                    const isErr = !!error[`post:${pid}`]
                    // CSV posts have `caption` only; JSON posts have `angle` + `prompts`
                    const copyText = p.caption
                      ? p.caption
                      : `${p.angle || ''}\n\n${(p.prompts || []).map((pr: string, i: number) => `${i + 1}. ${pr}`).join('\n')}`
                    const stateColour = {
                      today:    { bg: 'rgba(162,194,2,0.12)', border: '2px solid var(--lime)' },
                      done:     { bg: 'rgba(162,194,2,0.06)', border: '1px solid var(--f10)' },
                      missed:   { bg: '#fff', border: '1px solid var(--f10)' },
                      upcoming: { bg: '#fff', border: '1px solid var(--f10)' },
                      rest:     { bg: 'var(--f10)', border: '1px solid transparent' },
                    }[state]

                    return (
                      <div key={pi} style={{ borderRadius: 16, padding: '18px 20px', background: stateColour.bg, border: stateColour.border, opacity: state === 'rest' || done ? 0.75 : 1 }}>
                        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                          {!p.rest && (
                            <button type="button" className={`chk${done ? ' done' : ''}`} onClick={() => tick('post', pid)} disabled={isSav}
                              aria-label={done ? 'Mark not posted' : 'Mark as posted'} style={{ marginTop: 3, flexShrink: 0 }} />
                          )}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
                              <span style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(16px,1.8vw,20px)', textTransform: 'uppercase' }}>
                                {p.dateLabel}{p.time ? ` · ${p.time}` : ''}
                              </span>
                              {state === 'today'  && <span className="chip st-agreed">Post today</span>}
                              {state === 'missed' && <span className="chip st-proposed">Missed</span>}
                              {done               && <span className="chip st-agreed">Done</span>}
                              {state === 'rest'   && <span className="chip st-proposed">Rest day</span>}
                            </div>
                            {p.rest ? (
                              <p style={{ color: 'var(--f65)', fontSize: 15 }}>Planned rest day.</p>
                            ) : (
                              <>
                                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                                  {(p.day || p.type) && <span className="chip st-proposed">{[p.day, p.job].filter(Boolean).join(' · ') || p.type}</span>}
                                  {p.format && <span className="lab">{p.format}</span>}
                                </div>
                                <p style={{ fontWeight: 700, fontSize: 16, lineHeight: 1.4, margin: '0 0 12px', textDecoration: done ? 'line-through' : 'none', color: done ? 'var(--f65)' : undefined }}>{p.angle || p.caption}</p>
                                {(p.prompts?.length ?? 0) > 0 && (
                                  <div style={{ display: 'grid', gap: 8, margin: '0 0 14px' }}>
                                    {(p.prompts || []).map((pr, i) => (
                                      <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: 'var(--lime)', background: 'var(--forest)', borderRadius: 4, padding: '3px 6px', flexShrink: 0 }}>{i + 1}</span>
                                        <span style={{ fontSize: 14, color: 'var(--f80)', lineHeight: 1.5 }}>{pr}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                                <button type="button" className="btn ghost sm" style={{ marginTop: 14 }} onClick={() => copyToClipboard(copyText)}>Copy {p.caption ? 'post idea' : 'angle + prompts'}</button>
                                {isErr && <span style={{ fontSize: 12, color: 'var(--pink)', marginLeft: 10 }}>Couldn&apos;t save that</span>}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                </div>
                )}
              </div>
            )
          })}
        </div>

        {/* YOUR REEL CONTENT PROMPTS */}
        {monthReels && monthReels.reels.length > 0 && (
          <div>
            <div className="ph" style={{ marginBottom: 20 }}>
              <div>
                <h2 style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase', fontSize: 'clamp(17px,2vw,21px)', margin: 0 }}>Your Reel Content Prompts<span className="dot">.</span></h2>
              </div>
              <span className="lab">{reelCounts(selMonth).done} of {reelCounts(selMonth).total} filmed</span>
            </div>
            <div style={{ display: 'grid', gap: 16 }}>
              {[...monthReels.reels].sort((a, b) => a.suggestedDate.localeCompare(b.suggestedDate)).map(r => {
                const done  = isDone('reel', r.id)
                const isSav = !!saving[`reel:${r.id}`]
                const isErr = !!error[`reel:${r.id}`]
                return (
                  <div key={r.id} className="box" style={{ opacity: done ? 0.75 : 1 }}>
                    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                      <button type="button" className={`chk${done ? ' done' : ''}`} onClick={() => tick('reel', r.id)} disabled={isSav}
                        aria-label={done ? 'Mark not filmed' : 'Mark as filmed'} style={{ marginTop: 4, flexShrink: 0 }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
                          <span className="lab">Suggested: {r.dateLabel}</span>
                          {done && <span className="chip st-agreed">Done</span>}
                        </div>
                        <h3 style={{ margin: '0 0 8px', textDecoration: done ? 'line-through' : 'none', color: done ? 'var(--f65)' : undefined }}>{r.title}</h3>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                          <span className="chip st-proposed">{r.job}</span>
                          <span className="lab">{r.format}</span>
                          <span className="lab">{r.length}</span>
                        </div>
                        <p style={{ fontSize: 15, color: 'var(--f80)', margin: '0 0 14px', lineHeight: 1.5 }}>{r.idea}</p>
                        {r.scaffold && (
                          <div style={{ background: 'var(--forest)', borderRadius: 14, padding: '18px 20px', marginBottom: 16 }}>
                            <p className="lab" style={{ marginBottom: 14 }}>Fill-in script</p>
                            <div style={{ display: 'grid', gap: 12 }}>
                              {[
                                { label: 'Hook', text: r.scaffold.hook },
                                { label: 'On screen', text: r.scaffold.onScreen },
                                { label: 'Stake', text: r.scaffold.stake },
                                ...r.scaffold.body.map((b, i) => ({ label: `Beat ${i + 1}`, text: b })),
                                { label: 'Payoff', text: r.scaffold.payoff },
                                { label: 'Ask', text: r.scaffold.ask },
                                { label: 'Loop', text: r.scaffold.loop },
                              ].filter(x => x.text).map((x, i) => (
                                <div key={i}>
                                  <p className="lab" style={{ color: 'rgba(244,239,229,0.5)', marginBottom: 4 }}>{x.label}</p>
                                  <p style={{ color: 'var(--sand)', fontSize: 15, lineHeight: 1.5, margin: 0 }}>{scriptWithHighlights(x.text)}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {isErr && <span style={{ fontSize: 12, color: 'var(--pink)' }}>Couldn&apos;t save that</span>}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {monthWeeks.length === 0 && !monthReels && (
          <div className="empty">No social plan for this month yet.</div>
        )}
      </div>
    </div>
  )
}
