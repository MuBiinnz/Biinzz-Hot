import { sql } from '@payloadcms/db-postgres'
import {
  commitTransaction,
  createLocalReq,
  initTransaction,
  killTransaction,
  type Endpoint,
  type PayloadRequest,
} from 'payload'
import { z } from 'zod'

import { bolehKelolaIklan } from '@/access/iklan'
import {
  ALASAN_MAKS,
  SISTEM_IKLAN,
  applyTransitionKampanye,
  type KampanyeTransisi,
  type KodeTolakKampanye,
} from '@/domain/iklan/kampanye'
import { STATUS_KAMPANYE, type StatusKampanye } from '@/domain/iklan/konstanta'
import { logger } from '@/lib/logger'
import { revalidasiKonten } from '@/lib/revalidasi'
import { REQUEST_ID_HEADER, resolveRequestId } from '@/lib/request-id'

export type HasilTransisiKampanye =
  | { ok: true; kampanye: { id: number; status: StatusKampanye; statusReason: string | null } }
  | { ok: false; kode: KodeTolakKampanye | 'tidak_ditemukan'; reason: string }

interface AdapterDenganSesi {
  drizzle: { execute: (q: unknown) => Promise<unknown> }
  sessions?: Record<string, { db: { execute: (q: unknown) => Promise<unknown> } } | undefined>
}

async function kunciKampanye(req: PayloadRequest, id: number): Promise<void> {
  const adapter = req.payload.db as unknown as AdapterDenganSesi
  const idTx = req.transactionID ? String(await req.transactionID) : null
  const db = (idTx && adapter.sessions?.[idTx]?.db) || adapter.drizzle
  await db.execute(sql`select id from campaigns where id = ${id} for update`)
}

/**
 * Satu transisi status kampanye (TDD §6.2) dalam satu transaksi: kunci baris → baca → validasi
 * domain → patch → audit. Gagal di langkah mana pun = tidak ada yang tersimpan.
 */
export async function jalankanTransisiKampanye({
  req,
  idKampanye,
  ke,
  reason,
  override,
  sistem = false,
  now = new Date(),
}: {
  req: PayloadRequest
  idKampanye: number | string
  ke: StatusKampanye
  reason?: string | null
  override?: boolean
  sistem?: boolean
  now?: Date
}): Promise<HasilTransisiKampanye> {
  const { payload } = req
  const id = Number(idKampanye)
  const tidakAda = {
    ok: false,
    kode: 'tidak_ditemukan',
    reason: 'Kampanye tidak ditemukan.',
  } as const
  if (!Number.isInteger(id) || id <= 0) return tidakAda
  const aktor = sistem ? SISTEM_IKLAN : req.user
  if (!aktor)
    return { ok: false, kode: 'sesi', reason: 'Masuk dulu untuk mengubah status kampanye.' }
  // Tanpa hak kelola iklan: 403 sebelum membaca apa pun (tidak membocorkan ada/tidaknya kampanye).
  if (!sistem && !bolehKelolaIklan(aktor))
    return { ok: false, kode: 'wewenang', reason: 'Anda tidak berwenang mengelola iklan.' }

  const transaksiBaru = await initTransaction(req)
  try {
    await kunciKampanye(req, id)
    const kampanye = await payload.findByID({
      collection: 'campaigns',
      id,
      depth: 0,
      overrideAccess: true,
      req,
      disableErrors: true,
    })
    if (!kampanye) {
      if (transaksiBaru) await killTransaction(req)
      return tidakAda
    }
    const hasil = applyTransitionKampanye(
      kampanye as unknown as KampanyeTransisi,
      aktor as Parameters<typeof applyTransitionKampanye>[1],
      ke,
      now,
      { reason, override },
    )
    if (!hasil.ok) {
      if (transaksiBaru) await killTransaction(req)
      return hasil
    }
    const baru = await payload.update({
      collection: 'campaigns',
      id,
      data: hasil.patch,
      depth: 0,
      overrideAccess: true,
      context: { transisi: true },
      req,
    })
    await payload.create({
      collection: 'audit-logs',
      data: {
        ...hasil.audit,
        actor: hasil.audit.actor === null ? null : Number(hasil.audit.actor),
      },
      overrideAccess: true,
      req,
    })
    if (transaksiBaru) await commitTransaction(req)
    // Slot iklan publik bergantung pada status kampanye.
    revalidasiKonten('transisi-kampanye')
    return {
      ok: true,
      kampanye: { id: baru.id, status: baru.status, statusReason: baru.statusReason ?? null },
    }
  } catch (err) {
    if (transaksiBaru) await killTransaction(req)
    throw err
  }
}

const skemaBody = z.object({
  to: z.enum(STATUS_KAMPANYE),
  reason: z.string().max(ALASAN_MAKS).nullish(),
  override: z.boolean().optional(),
})

const STATUS_HTTP: Record<Extract<HasilTransisiKampanye, { ok: false }>['kode'], number> = {
  sesi: 401,
  wewenang: 403,
  tidak_ditemukan: 404,
  tidak_sah: 409,
  syarat: 422,
}

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store' } })

/** `POST /api/campaigns/:id/transition` `{ to, reason?, override? }` (TDD §7.3). */
export const endpointTransisiKampanye: Endpoint = {
  path: '/:id/transition',
  method: 'post',
  handler: async (req) => {
    const requestId = resolveRequestId(req.headers.get(REQUEST_ID_HEADER))
    if (!req.user) return json({ error: 'Masuk dulu untuk mengubah status kampanye.' }, 401)
    const body = await req.json?.().catch(() => null)
    const input = skemaBody.safeParse(body)
    if (!input.success) return json({ error: 'Permintaan tidak valid.' }, 400)
    try {
      const hasil = await jalankanTransisiKampanye({
        req,
        idKampanye: String(req.routeParams?.id ?? ''),
        ke: input.data.to,
        reason: input.data.reason,
        override: input.data.override,
      })
      if (!hasil.ok) return json({ error: hasil.reason, kode: hasil.kode }, STATUS_HTTP[hasil.kode])
      logger.info('transisi kampanye', {
        requestId,
        kampanye: hasil.kampanye.id,
        ke: hasil.kampanye.status,
        aktor: req.user.id,
      })
      return json({ doc: hasil.kampanye })
    } catch (err) {
      logger.error('transisi kampanye gagal', { requestId, err })
      return json({ error: 'Terjadi kesalahan. Coba lagi.', requestId }, 500)
    }
  },
}

/**
 * Job perapian (TDD §6.2): scheduled → active saat mulai tiba, scheduled/active/paused → completed
 * saat periode lewat. Ketepatan tayang tidak bergantung pada job ini (`statusEfektif`).
 */
export async function rapikanStatusKampanye(
  payload: PayloadRequest['payload'],
  now = new Date(),
): Promise<{ diaktifkan: number; diselesaikan: number }> {
  const iso = now.toISOString()
  const { docs } = await payload.find({
    collection: 'campaigns',
    overrideAccess: true,
    depth: 0,
    pagination: false,
    select: { status: true, startAt: true, endAt: true },
    where: {
      or: [
        { and: [{ status: { equals: 'scheduled' } }, { startAt: { less_than_equal: iso } }] },
        {
          and: [
            { status: { in: ['scheduled', 'active', 'paused'] } },
            { endAt: { less_than_equal: iso } },
          ],
        },
      ],
    },
  })
  const hasil = { diaktifkan: 0, diselesaikan: 0 }
  for (const k of docs) {
    const selesai = new Date(k.endAt).getTime() <= now.getTime()
    const ke: StatusKampanye = selesai ? 'completed' : 'active'
    const req = await createLocalReq({}, payload)
    const r = await jalankanTransisiKampanye({ req, idKampanye: k.id, ke, sistem: true, now })
    if (r.ok) hasil[selesai ? 'diselesaikan' : 'diaktifkan']++
  }
  return hasil
}
