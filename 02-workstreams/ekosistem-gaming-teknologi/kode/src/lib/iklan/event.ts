import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

import {
  PembatasEvent,
  bacaToken,
  garamHarian,
  hashPengunjung,
  kunciDedupe,
  pastiBot,
  type IsiToken,
  type JenisEvent,
} from '@/domain/iklan/metrik'
import { logger } from '@/lib/logger'

export type HasilEvent =
  | { status: 'dicatat' }
  | { status: 'duplikat' }
  | {
      status: 'ditolak'
      alasan: 'bot' | 'token' | 'kedaluwarsa' | 'batas' | 'tidak_valid' | 'luar_periode'
    }

/** Satu pembatas per proses Node (deploy satu server, TDD §11). */
const pembatas = new PembatasEvent()

interface Konteks {
  payload: Payload
  token: string
  ip: string
  userAgent: string | null
  rahasia: string
  now?: number
  /** Disuntik test agar tidak berbagi pembatas global. */
  pembatasEvent?: PembatasEvent
}

const idDari = (r: unknown) => Number(typeof r === 'object' && r ? (r as { id: unknown }).id : r)

/** Memastikan isi token cocok dengan DB dan kampanye sedang dalam periode tayang. */
async function validasiTayang(payload: Payload, isi: IsiToken, now: number) {
  const creative = await payload.findByID({
    collection: 'ad-creatives',
    id: isi.creativeId,
    depth: 0,
    overrideAccess: true,
    disableErrors: true,
    select: { campaign: true, destinationUrl: true },
  })
  if (!creative || idDari(creative.campaign) !== isi.campaignId) return null
  const [kampanye, slot] = await Promise.all([
    payload.findByID({
      collection: 'campaigns',
      id: isi.campaignId,
      depth: 0,
      overrideAccess: true,
      disableErrors: true,
      select: { status: true, startAt: true, endAt: true, slots: true },
    }),
    payload.find({
      collection: 'ad-slots',
      depth: 0,
      overrideAccess: true,
      limit: 1,
      where: { key: { equals: isi.slotKey } },
      select: { key: true },
    }),
  ])
  const idSlot = slot.docs[0]?.id
  if (!kampanye || !idSlot) return null
  const dalamPeriode =
    (kampanye.status === 'scheduled' || kampanye.status === 'active') &&
    new Date(kampanye.startAt).getTime() <= now &&
    now < new Date(kampanye.endAt).getTime() &&
    (kampanye.slots ?? []).map(idDari).includes(idSlot)
  return { destinationUrl: creative.destinationUrl, idSlot, dalamPeriode }
}

/**
 * Mencatat satu impresi/klik (TDD §6.4): filter bot → token HMAC → rate limit per pengunjung →
 * cocokkan DB + periode → `INSERT … ON CONFLICT (dedupe_key) DO NOTHING`.
 */
export async function catatEvent(
  jenis: JenisEvent,
  { payload, token, ip, userAgent, rahasia, now = Date.now(), pembatasEvent = pembatas }: Konteks,
): Promise<HasilEvent & { destinationUrl?: string }> {
  // Isi token dibaca lebih dulu (juga bila kedaluwarsa) agar klik yang tidak dihitung tetap bisa
  // diarahkan ke tujuan; tanpa tanda tangan sah tidak ada tujuan.
  const t = bacaToken(token, rahasia, now)
  const isi = t.ok || t.alasan === 'kedaluwarsa' ? t.isi : null
  const tayang = isi ? await validasiTayang(payload, isi, now) : null
  const tujuan = tayang?.destinationUrl
  const tolak = (alasan: Extract<HasilEvent, { status: 'ditolak' }>['alasan']) => {
    logger.debug('event iklan ditolak', { jenis, alasan })
    return { status: 'ditolak' as const, alasan, destinationUrl: tujuan }
  }
  if (!t.ok) return tolak(t.alasan === 'kedaluwarsa' ? 'kedaluwarsa' : 'token')
  if (pastiBot(userAgent)) return tolak('bot')
  const visitor = hashPengunjung(ip, userAgent ?? '', garamHarian(rahasia, now))
  if (!pembatasEvent.boleh(visitor, now)) return tolak('batas')
  if (!tayang) return tolak('tidak_valid')
  if (!tayang.dalamPeriode) return tolak('luar_periode')

  const dedupe = kunciDedupe(jenis, t.isi.creativeId, visitor, now)
  const hasil = (await payload.db.drizzle.execute(sql`
    insert into ad_events (creative_id, campaign_id, slot_id, type, occurred_at, dedupe_key)
    values (${t.isi.creativeId}, ${t.isi.campaignId}, ${tayang.idSlot}, ${jenis},
            ${new Date(now).toISOString()}, ${dedupe})
    on conflict (dedupe_key) do nothing
    returning id
  `)) as { rows?: unknown[] }
  return (hasil.rows?.length ?? 0) > 0
    ? { status: 'dicatat', destinationUrl: tujuan }
    : { status: 'duplikat', destinationUrl: tujuan }
}
