import config from '@payload-config'
import { getPayload } from 'payload'

import { rahasiaTokenIklan } from '@/lib/env'
import { catatEvent } from '@/lib/iklan/event'
import { ambilIp } from '@/lib/lead/keamanan'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const arahkan = (url: string) =>
  new Response(null, {
    status: 302,
    headers: { location: url, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  })

/** Hanya URL https dari DB yang boleh jadi tujuan: tidak ada open redirect. */
const tujuanAman = (url: string | undefined) => {
  try {
    return url && new URL(url).protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

/**
 * `GET /api/iklan/klik/:token`: catat klik lalu 302 ke `destinationUrl` dari DB (TDD §6.4).
 * Klik yang tidak dihitung (bot, duplikat, token kedaluwarsa) tetap diarahkan bila tanda tangannya
 * sah; token palsu diarahkan ke beranda.
 */
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  try {
    const hasil = await catatEvent('click', {
      payload: await getPayload({ config }),
      token,
      ip: ambilIp(request.headers),
      userAgent: request.headers.get('user-agent'),
      rahasia: rahasiaTokenIklan(),
    })
    const tujuan = tujuanAman(hasil.destinationUrl)
    if (tujuan) return arahkan(tujuan)
  } catch (err) {
    logger.error('klik iklan gagal', { err })
  }
  return arahkan(new URL('/', request.url).toString())
}
