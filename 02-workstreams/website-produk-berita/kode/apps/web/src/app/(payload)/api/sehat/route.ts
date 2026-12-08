import config from '@payload-config'
import { sql } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'

export const dynamic = 'force-dynamic'

const TANPA_CACHE = { 'Cache-Control': 'no-store' }

export async function GET(): Promise<Response> {
  try {
    const payload = await getPayload({ config })
    await payload.db.drizzle.execute(sql`select 1`)
    return Response.json({ ok: true, db: true }, { headers: TANPA_CACHE })
  } catch {
    return Response.json({ ok: false, db: false }, { status: 503, headers: TANPA_CACHE })
  }
}
