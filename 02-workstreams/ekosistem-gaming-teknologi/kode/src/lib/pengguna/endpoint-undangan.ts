import type { Endpoint } from 'payload'

import { isAdminPlus, type PenggunaAkses } from '@/access/peran'
import { bolehMengundang } from '@/domain/pengguna/audit-pengguna'
import { logger } from '@/lib/logger'
import { REQUEST_ID_HEADER, resolveRequestId } from '@/lib/request-id'

import { buatUndangan } from './undangan'

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store' } })

/** `POST /api/users/:id/undangan` → `{tautan, berlakuSampai, terkirim}`. Hanya admin+ (TDD §5.2). */
export const endpointUndangan: Endpoint = {
  path: '/:id/undangan',
  method: 'post',
  handler: async (req) => {
    const requestId = resolveRequestId(req.headers.get(REQUEST_ID_HEADER))
    const aktor = req.user as PenggunaAkses | null
    if (!aktor) return json({ error: 'Masuk dulu.' }, 401)
    if (!isAdminPlus(aktor)) return json({ error: 'Anda tidak berwenang.' }, 403)

    const id = Number(req.routeParams?.id)
    const target = Number.isInteger(id)
      ? await req.payload.findByID({
          collection: 'users',
          id,
          depth: 0,
          overrideAccess: true,
          disableErrors: true,
        })
      : null
    if (!target) return json({ error: 'Pengguna tidak ditemukan.' }, 404)
    if (!bolehMengundang(aktor, target)) return json({ error: 'Anda tidak berwenang.' }, 403)
    if (target.status === 'nonaktif') {
      return json({ error: 'Akun ini nonaktif. Aktifkan dulu sebelum mengirim undangan.' }, 409)
    }

    try {
      const hasil = await buatUndangan(req.payload, target, req)
      await req.payload.create({
        collection: 'audit-logs',
        overrideAccess: true,
        req,
        data: {
          actor: Number(aktor.id),
          action: 'pengguna.undangan',
          entityType: 'users',
          entityId: String(target.id),
          meta: { terkirim: hasil.terkirim },
        },
      })
      return json(hasil)
    } catch (err) {
      logger.error('undangan gagal dibuat', { requestId, err })
      return json({ error: 'Terjadi kesalahan. Coba lagi.', requestId }, 500)
    }
  },
}
