/**
 * Parse Ben's portal setup CSV into roadmap data + tasks.
 * CSV columns: Section, Number, Title, Description, Date, Week starting, Target, Notes
 */

function parseDate(raw: string): string | null {
  if (!raw?.trim()) return null
  // Handle DD/MM/YYYY or DD/MM/YYYY (placeholder)
  const clean = raw.replace(/\s*\(.*\)/, '').trim()
  const m = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (!m) return null
  const [, d, mo, y] = m
  return `${y}-${mo.padStart(2,'0')}-${d.padStart(2,'0')}`
}

function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (ch === '"') {
      if (inQuotes && text[i+1] === '"') { cell += '"'; i += 2; continue }
      inQuotes = !inQuotes
    } else if (ch === ',' && !inQuotes) {
      row.push(cell); cell = ''
    } else if ((ch === '\n' || (ch === '\r' && text[i+1] === '\n')) && !inQuotes) {
      if (ch === '\r') i++
      row.push(cell); cell = ''
      if (row.some(c => c.trim())) rows.push(row)
      row = []
    } else {
      cell += ch
    }
    i++
  }
  if (cell || row.length) { row.push(cell); if (row.some(c => c.trim())) rows.push(row) }
  return rows
}

export function parseSetupCSV(csvText: string) {
  const rows = parseCSV(csvText)
  // Skip header row
  const data = rows.slice(1)

  const result: any = {
    programme: '',
    client:    {},
    period:    {},
    northStar: '',
    now:       [],
    then:      [],
    why:       {},
    rhythm:    [],
    dashboard: { metrics: [] },
    projects:  [{}, {}, {}],
    keyDates:  [],
    social:    { strategy: {}, weeks: [], reelBank: [] },
    note:      {},
  }

  const tasks: any[] = []

  // Build a week map for social: weekNum -> { focus, posts[], start }
  const weekMap: Record<number, { focus: string; posts: any[]; start: string }> = {}

  for (const row of data) {
    const [section, num, title, desc, dateRaw, weekRaw, target, notes] = row.map(c => c.trim())
    if (!section) continue

    const s = section.toLowerCase()

    if (s === 'programme basics') {
      if (/programme name/i.test(title)) result.programme = desc
      if (/client first name/i.test(title)) result.client.first = desc
      if (/start date/i.test(title)) result.period.start = parseDate(weekRaw || dateRaw) || ''
      if (/end date/i.test(title))   result.period.end   = parseDate(dateRaw) || ''
      if (/north star/i.test(title)) result.northStar = desc
    }

    else if (s === 'big 3 metrics') {
      const n = parseInt(num) - 1
      if (n >= 0 && n < 3) {
        result.dashboard.metrics[n] = {
          metric:      title,
          description: desc,
          target:      target ? parseFloat(target.replace(/[^0-9.]/g, '')) || target : undefined,
        }
      }
    }

    else if (s === 'other metrics') {
      result.dashboard.metrics.push({
        metric:      title,
        description: desc,
        target:      target || undefined,
      })
    }

    else if (s === 'projects') {
      const idx = num === 'P1' ? 0 : num === 'P2' ? 1 : num === 'P3' ? 2 : -1
      if (idx >= 0) {
        result.projects[idx] = {
          ...(result.projects[idx] || {}),
          title:   title,
          promise: desc,
        }
      }
    }

    else if (s === 'key dates') {
      const d = parseDate(dateRaw)
      if (d || title) {
        result.keyDates.push({
          date:  d || '',
          label: title,
          title: desc,
          big:   /key/i.test(notes),
        })
      }
    }

    else if (s === 'where they are now') {
      if (desc) result.now.push(desc)
    }

    else if (s === "where they're going" || s === 'where they\'re going') {
      if (desc) result.then.push(desc)
    }

    else if (s === 'why it matters') {
      if (/quote/i.test(title))   result.why.quote   = desc
      if (/because/i.test(title)) result.why.because = desc
    }

    else if (s === 'monthly rhythm') {
      const idx = parseInt(num) - 1
      if (idx >= 0) {
        while (result.rhythm.length <= idx) result.rhythm.push({})
        result.rhythm[idx] = { month: title, focus: desc }
      }
    }

    else if (s === 'tasks') {
      const projectMatch = (notes || num || '').match(/P([123])/)
      const proj = projectMatch ? parseInt(projectMatch[1]) : 1
      const due  = parseDate(dateRaw)
      const week = parseDate(weekRaw)
      tasks.push({
        id:      num || `task-${Date.now()}-${Math.random()}`,
        title,
        detail:  desc,
        owner:   'Cactus',
        project: proj,
        due:     due || '',
        week:    week || '',
        status:  'pending',
      })
    }

    else if (s === 'social strategy') {
      if (/goal/i.test(title))     result.social.strategy.goal     = desc
      if (/audience/i.test(title)) result.social.strategy.audience = desc
      if (/voice/i.test(title))    result.social.strategy.voice    = desc
    }

    else if (s === 'social weekly prompts') {
      // "Week N" = week heading row; "Week N Post N" = individual post
      const weekMatch = num.match(/^Week\s+(\d+)$/i)
      const postMatch = num.match(/^Week\s+(\d+)\s+Post\s+(\d+)$/i)
      if (weekMatch) {
        const wn = parseInt(weekMatch[1])
        if (!weekMap[wn]) weekMap[wn] = { focus: '', posts: [], start: '' }
        weekMap[wn].focus = title
        weekMap[wn].start = parseDate(weekRaw) || ''
      } else if (postMatch) {
        const wn = parseInt(postMatch[1])
        if (!weekMap[wn]) weekMap[wn] = { focus: '', posts: [], start: '' }
        weekMap[wn].posts.push({
          caption: desc || title,
          type: 'post',
        })
      }
    }

    else if (s === 'reel ideas') {
      if (title) {
        result.social.reelBank.push({
          hook:   title,
          detail: desc,
        })
      }
    }

    else if (s === 'message from ben') {
      if (/greeting/i.test(title))  result.note.greeting = desc
      if (/sign.?off/i.test(title)) result.note.signoff  = desc
      if (/body/i.test(title)) {
        result.note.body = desc.split(/\n\n+/).map((s: string) => s.trim()).filter(Boolean)
      }
    }
  }

  // Convert weekMap to weeks array — use `start` date as the `week` field so the portal
  // treats it the same as JSON-uploaded data (which uses a date string, not a week number)
  const weekNums = Object.keys(weekMap).map(Number).sort((a, b) => a - b)
  result.social.weeks = weekNums.map(n => ({
    week:  weekMap[n].start || String(n),   // date string when available, fallback to "1","2"…
    focus: weekMap[n].focus,
    start: weekMap[n].start || '',
    posts: weekMap[n].posts,
  }))

  // Filter out empty projects
  result.projects = result.projects.filter((p: any) => p.title)

  return { data: result, tasks }
}
