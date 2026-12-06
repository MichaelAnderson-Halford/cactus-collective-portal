export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { neon } from '@neondatabase/serverless'

export async function POST(req: NextRequest) {
  try {
    const { sql: sqlText } = await req.json()
    if (!sqlText) return NextResponse.json({ ok: false, error: 'No SQL provided' })

    // Use the raw neon client to execute the SQL as-is
    const db = neon(process.env.DATABASE_URL!)

    // Split on semicolons, run each statement individually
    const statements = sqlText
      .split(';')
      .map((s: string) => s.trim())
      .filter((s: string) => s.length > 0 && !s.startsWith('--'))

    for (const stmt of statements) {
      await db(stmt)
    }

    return NextResponse.json({ ok: true, rows: statements.length })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message })
  }
}
