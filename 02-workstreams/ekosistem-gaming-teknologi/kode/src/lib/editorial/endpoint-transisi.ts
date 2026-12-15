import type { Endpoint } from 'payload'
import { z } from 'zod'

import { STATUS_ARTIKEL } from '@/domain/editorial/artikel'
import { CATATAN_MAKS } from '@/domain/editorial/transisi'
import { logger } from '@/lib/logger'
import { REQUEST_ID_HEADER, resolveRequestId } from '@/lib/request-id'

import { jalankanTransisi, type HasilJalankanTransisi } from './transisi-server'

const skemaBody = z.object({
  to: z.enum(STATUS_ARTIKEL),
  notes: z.string().max(CATATAN_MAKS).nullish(),
  publishAt: z.string().max(40).nullish(),
})

type KodeGagal = Extract<HasilJalankanTransisi, { ok: false }>['kode']

const STATUS_HTTP: Record<KodeGagal, number> = {
  sesi: 401,
  wewenang: 403,
  tidak_ditemukan: 404,
  tidak_sah: 409,
  syarat: 422,
}

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store' } })

/** `POST /api/articles/:id/transition` `{ to, notes?, publishAt? }` (TDD §6.1, §7.3). */
export const endpointTransisi: Endpoint = {
  path: '/:id/transition',
  method: 'post',
  handler: async (req) => {
    const requestId = resolveRequestId(req.headers.get(REQUEST_ID_HEADER))
    if (!req.user) return json({ error: 'Masuk dulu untuk mengubah status artikel.' }, 401)

    const body = await req.json?.().catch(() => null)
    const input = skemaBody.safeParse(body)
    if (!input.success) return json({ error: 'Permintaan tidak valid.' }, 400)

    try {
      const hasil = await jalankanTransisi({
        req,
        idArtikel: String(req.routeParams?.id ?? ''),
        ke: input.data.to,
        notes: input.data.notes,
        publishAt: input.data.publishAt,
      })
      if (!hasil.ok) return json({ error: hasil.reason, kode: hasil.kode }, STATUS_HTTP[hasil.kode])
      logger.info('transisi artikel', {
        requestId,
        artikel: hasil.artikel.id,
        ke: hasil.artikel.status,
        aktor: req.user.id,
      })
      return json({ doc: hasil.artikel })
    } catch (err) {
      logger.error('transisi artikel gagal', { requestId, err })
      return json({ error: 'Terjadi kesalahan. Coba lagi.', requestId }, 500)
    }
  },
}
