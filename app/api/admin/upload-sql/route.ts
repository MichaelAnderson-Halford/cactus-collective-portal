import { NextRequest, NextResponse } from 'next/server'
import { neon } from '@neondatabase/serverless'

export async function POST(req: NextRequest) {
  try {
    const { sql: sqlText } = await req.json()
    if (!sqlText) return NextResponse.json({ ok: false, error: 'No SQL provided' })

    // Use the raw neon client to execute the SQL as-is
    const db = neon(process.env.DATABASE_URL!)
    await db(sqlText)

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message })
  }
}
