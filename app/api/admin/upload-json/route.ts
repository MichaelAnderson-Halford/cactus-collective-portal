export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import sql from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const { slug, data } = await req.json()
    if (!slug || !data) return NextResponse.json({ ok: false, error: 'Missing slug or data' })

    // Normalise Ben's intake format — unwrap nested roadmap key if present
    let normalised: any = { ...data }
    if (data.roadmap && typeof data.roadmap === 'object') {
      normalised = { ...data.roadmap }
    }
    if (data.social)   normalised.social   = data.social
    if (data.metrics)  normalised.metrics  = data.metrics

    // Ben's meta is an object; the portal uses an array — don't overwrite
    if (typeof normalised.meta === 'object' && !Array.isArray(normalised.meta)) {
      delete normalised.meta
    }

    // Upsert into roadmaps
    await sql`
      INSERT INTO roadmaps (client_slug, data)
      VALUES (${slug}, ${JSON.stringify(normalised)}::jsonb)
      ON CONFLICT (client_slug)
      DO UPDATE SET data = ${JSON.stringify(normalised)}::jsonb
    `

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message })
  }
}
