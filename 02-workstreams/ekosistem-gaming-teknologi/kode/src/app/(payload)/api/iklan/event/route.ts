import config from '@payload-config'
import { getPayload } from 'payload'

import { rahasiaTokenIklan } from '@/lib/env'
import { catatEvent } from '@/lib/iklan/event'
import { ambilIp } from '@/lib/lead/keamanan'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const MAKS_BODY = 1024
const KOSONG = () => new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } })

/**
 * `POST /api/iklan/event` `{ token }`: impresi dari `navigator.sendBeacon` (TDD §6.4). Selalu 204,
 * termasuk saat ditolak, agar bot tidak mendapat umpan balik.
 */
export async function POST(request: Request) {
  try {
    const teks = await request.text()
    if (teks.length > MAKS_BODY) return KOSONG()
    const body = JSON.parse(teks) as { token?: unknown }
    if (typeof body?.token !== 'string') return KOSONG()
    await catatEvent('impression', {
      payload: await getPayload({ config }),
      token: body.token,
      ip: ambilIp(request.headers),
      userAgent: request.headers.get('user-agent'),
      rahasia: rahasiaTokenIklan(),
    })
  } catch (err) {
    if (!(err instanceof SyntaxError)) logger.error('event iklan gagal', { err })
  }
  return KOSONG()
}
