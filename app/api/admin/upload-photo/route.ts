export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import sql from '@/lib/db'
import { SESSION_COOKIE } from '@/lib/auth'

async function checkAdmin() {
  const token = cookies().get(SESSION_COOKIE)?.value
  if (!token) return false
  const rows = await sql`SELECT email FROM sessions WHERE token = ${token} AND expires_at > now()`
  return rows.length > 0
}

export async function POST(req: NextRequest) {
  if (!await checkAdmin()) return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })

  const form = await req.formData()
  const file = form.get('photo') as File | null
  const slug = form.get('slug') as string | null

  if (!file || !slug) return NextResponse.json({ ok: false, error: 'Missing file or slug' })

  // Validate type
  if (!file.type.startsWith('image/')) return NextResponse.json({ ok: false, error: 'Must be an image' })
  if (file.size > 5 * 1024 * 1024) return NextResponse.json({ ok: false, error: 'Max 5MB' })

  const ext  = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const name = `${slug}.${ext}`
  const dir  = join(process.cwd(), 'public', 'img', 'clients')

  await mkdir(dir, { recursive: true })
  const bytes = await file.arrayBuffer()
  await writeFile(join(dir, name), Buffer.from(bytes))

  // Update the roadmap data with the photo filename
  const existing = await sql`SELECT data FROM roadmaps WHERE client_slug = ${slug}`
  if (existing[0]) {
    const rawData = existing[0].data
    const current = typeof rawData === 'string' ? JSON.parse(rawData) : rawData
    const updated = { ...current, hero: { ...(current.hero || {}), photo: `clients/${name}` } }
    await sql`UPDATE roadmaps SET data = ${JSON.stringify(updated)}::jsonb WHERE client_slug = ${slug}`
  }

  return NextResponse.json({ ok: true, path: `clients/${name}` })
}
