import { sql } from '@payloadcms/db-postgres'
import type { Endpoint, Payload } from 'payload'

import { bolehKelolaIklan } from '@/access/iklan'
import {
  ZONA_LAPORAN,
  bacaRentang,
  rentangBawaan,
  susunLaporan,
  type BarisEvent,
  type JenisEventLaporan,
  type Laporan,
} from '@/domain/iklan/laporan'
import { logger } from '@/lib/logger'
import { REQUEST_ID_HEADER, resolveRequestId } from '@/lib/request-id'

export type HasilLaporan =
  { ok: true; laporan: Laporan } | { ok: false; status: 400 | 401 | 403 | 404; pesan: string }

type Baris = {
  creative_id: number | null
  slot_id: number | null
  tanggal: string
  type: JenisEventLaporan
  jumlah: number
}

/**
 * Laporan satu kampanye (TDD §6.4, ADS-05): impresi, klik, CTR per creative, slot, dan hari WIB.
 * Hak akses dicek di sini: hanya admin+ atau editor dengan `canManageAds`.
 */
export async function bacaLaporanKampanye({
  payload,
  user,
  idKampanye,
  dari,
  sampai,
  now = new Date(),
}: {
  payload: Payload
  user: unknown
  idKampanye: number | string
  dari?: string | null
  sampai?: string | null
  now?: Date
}): Promise<HasilLaporan> {
  if (!user) return { ok: false, status: 401, pesan: 'Masuk dulu untuk melihat laporan.' }
  if (!bolehKelolaIklan(user))
    return { ok: false, status: 403, pesan: 'Anda tidak berwenang melihat laporan iklan.' }

  const id = Number(idKampanye)
  const tidakAda = { ok: false, status: 404, pesan: 'Kampanye tidak ditemukan.' } as const
  if (!Number.isInteger(id) || id <= 0) return tidakAda
  const kampanye = await payload
    .findByID({
      collection: 'campaigns',
      id,
      depth: 0,
      overrideAccess: true,
      select: { startAt: true, endAt: true, slots: true },
    })
    .catch(() => null)
  if (!kampanye) return tidakAda

  const rentang = bacaRentang({ dari, sampai }, rentangBawaan(kampanye, now))
  if (!rentang.ok) return { ok: false, status: 400, pesan: rentang.pesan }
  const { mulai, akhir } = rentang.rentang

  const [hasilQuery, creatives, slots] = await Promise.all([
    payload.db.drizzle.execute(sql`
      select creative_id, slot_id,
        to_char(occurred_at at time zone ${ZONA_LAPORAN}, 'YYYY-MM-DD') as tanggal,
        type, count(*)::int as jumlah
      from ad_events
      where campaign_id = ${id}
        and occurred_at >= ${mulai.toISOString()} and occurred_at < ${akhir.toISOString()}
      group by 1, 2, 3, 4`),
    payload.find({
      collection: 'ad-creatives',
      depth: 0,
      overrideAccess: true,
      pagination: false,
      select: { name: true },
      where: { campaign: { equals: id } },
    }),
    payload.find({
      collection: 'ad-slots',
      depth: 0,
      overrideAccess: true,
      pagination: false,
      select: { placement: true, key: true },
    }),
  ])

  const baris: BarisEvent[] = (hasilQuery as unknown as { rows: Baris[] }).rows.map((r) => ({
    creative: r.creative_id,
    slot: r.slot_id,
    tanggal: r.tanggal,
    jenis: r.type,
    jumlah: Number(r.jumlah),
  }))
  // Slot yang dipilih kampanye selalu tampil; slot lain hanya bila pernah punya event.
  const slotKampanye = new Set(
    (kampanye.slots ?? []).map((s) => (typeof s === 'object' ? s.id : s)),
  )
  const slotDipakai = new Set(baris.map((b) => b.slot))
  const laporan = susunLaporan(baris, rentang.rentang, {
    creative: creatives.docs.map((c) => ({ id: c.id, nama: c.name })),
    slot: slots.docs
      .filter((s) => slotKampanye.has(s.id) || slotDipakai.has(s.id))
      .map((s) => ({ id: s.id, nama: s.placement || s.key })),
  })
  return { ok: true, laporan }
}

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store' } })

/** `GET /api/campaigns/:id/report?dari=YYYY-MM-DD&sampai=YYYY-MM-DD` (TDD §7.3). */
export const endpointLaporanKampanye: Endpoint = {
  path: '/:id/report',
  method: 'get',
  handler: async (req) => {
    const requestId = resolveRequestId(req.headers.get(REQUEST_ID_HEADER))
    const url = new URL(req.url ?? '', 'http://lokal')
    try {
      const hasil = await bacaLaporanKampanye({
        payload: req.payload,
        user: req.user,
        idKampanye: String(req.routeParams?.id ?? ''),
        dari: url.searchParams.get('dari'),
        sampai: url.searchParams.get('sampai'),
      })
      if (!hasil.ok) return json({ error: hasil.pesan }, hasil.status)
      return json({ laporan: hasil.laporan })
    } catch (err) {
      logger.error('laporan kampanye gagal', { requestId, err })
      return json({ error: 'Laporan gagal dimuat. Coba lagi.', requestId }, 500)
    }
  },
}
