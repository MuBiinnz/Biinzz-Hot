import { sql } from '@payloadcms/db-postgres'
import config from '@payload-config'
import { getPayload } from 'payload'

import { logger } from '@/lib/logger'
import { REQUEST_ID_HEADER } from '@/lib/request-id'

export const dynamic = 'force-dynamic'

/** Health check publik: hanya status, tanpa detail internal (TDD §7.3). */
export async function GET(request: Request) {
  const requestId = request.headers.get(REQUEST_ID_HEADER) ?? undefined
  try {
    const payload = await getPayload({ config })
    await payload.db.drizzle.execute(sql`select 1`)
    return Response.json({ ok: true, db: 'ok' }, { headers: { 'cache-control': 'no-store' } })
  } catch (err) {
    logger.error('health check gagal', { requestId, err })
    return Response.json(
      { ok: false, db: 'error' },
      { status: 503, headers: { 'cache-control': 'no-store' } },
    )
  }
}
