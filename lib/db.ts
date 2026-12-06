import { neon } from '@neondatabase/serverless'

// Defer connection until first query — avoids build-time failures
let _sql: ReturnType<typeof neon> | null = null

function getSql() {
  if (!_sql) {
    if (!process.env.DATABASE_URL) throw new Error('No DATABASE_URL')
    _sql = neon(process.env.DATABASE_URL)
  }
  return _sql
}

// Wrapper typed as returning any[] so callers don't fight the neon union type
const sql = (strings: TemplateStringsArray, ...values: unknown[]): Promise<any[]> =>
  getSql()(strings, ...values) as Promise<any[]>

export default sql
