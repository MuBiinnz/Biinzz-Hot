import { sql } from '@payloadcms/db-postgres'
import { commitTransaction, initTransaction, killTransaction, type PayloadRequest } from 'payload'

import type { StatusArtikel } from '@/domain/editorial/artikel'
import {
  SISTEM,
  applyTransition,
  type AktorTransisi,
  type ArtikelTransisi,
  type KodeTolak,
} from '@/domain/editorial/transisi'
import { rencanaNotifikasi } from '@/domain/editorial/notifikasi'
import { revalidasiKonten } from '@/lib/revalidasi'

export interface PermintaanTransisi {
  req: PayloadRequest
  idArtikel: number | string
  ke: StatusArtikel
  notes?: string | null
  publishAt?: string | null
  /** Dijalankan job penjadwalan, bukan pengguna. */
  sistem?: boolean
  now?: Date
}

export type HasilJalankanTransisi =
  | {
      ok: true
      artikel: {
        id: number
        status: StatusArtikel
        publishAt?: string | null
        publishedAt?: string | null
      }
    }
  | { ok: false; kode: KodeTolak | 'tidak_ditemukan'; reason: string }

interface AdapterDenganSesi {
  drizzle: { execute: (q: unknown) => Promise<unknown> }
  sessions?: Record<string, { db: { execute: (q: unknown) => Promise<unknown> } } | undefined>
}

/**
 * Mengunci baris artikel sampai transaksi selesai, agar dua transisi bersamaan atas artikel yang
 * sama berjalan berurutan dan yang kedua membaca status terbaru. Mengikuti cara Payload memilih
 * sesi transaksi (`getTransaction` di @payloadcms/drizzle).
 */
async function kunciArtikel(req: PayloadRequest, id: number): Promise<void> {
  const adapter = req.payload.db as unknown as AdapterDenganSesi
  const idTx = req.transactionID ? String(await req.transactionID) : null
  const db = (idTx && adapter.sessions?.[idTx]?.db) || adapter.drizzle
  await db.execute(sql`select id from articles where id = ${id} for update`)
}

const idDari = (r: unknown): number | null => {
  if (r == null) return null
  const id = typeof r === 'object' ? (r as { id?: unknown }).id : r
  return id == null ? null : Number(id)
}

/** Membuat notifikasi in-app untuk transisi ini (dalam transaksi yang sama). Aktor tidak dikirimi. */
async function buatNotifikasi(
  req: PayloadRequest,
  artikel: { id: number; title?: string | null; author?: unknown },
  ke: StatusArtikel,
  notes: string | null,
  idAktor: number | null,
): Promise<void> {
  const rencana = rencanaNotifikasi(artikel.title ?? 'Tanpa judul', ke, notes)
  if (!rencana) return
  let penerima: number[]
  if (rencana.penerima === 'penulis') {
    const penulis = idDari(artikel.author)
    penerima = penulis === null ? [] : [penulis]
  } else {
    const { docs } = await req.payload.find({
      collection: 'users',
      overrideAccess: true,
      depth: 0,
      limit: 100,
      pagination: false,
      select: { role: true },
      where: {
        and: [
          { role: { in: ['super-admin', 'admin', 'editor'] } },
          { status: { equals: 'aktif' } },
        ],
      },
      req,
    })
    penerima = docs.map((d) => d.id)
  }
  for (const recipient of penerima.filter((id) => id !== idAktor)) {
    await req.payload.create({
      collection: 'notifications',
      overrideAccess: true,
      req,
      data: {
        recipient,
        type: rencana.type,
        message: rencana.message,
        link: `/admin/collections/articles/${artikel.id}`,
      },
    })
  }
}

/**
 * Menjalankan satu transisi status artikel (TDD §6.1) dalam satu transaksi DB:
 * kunci baris → baca dengan hak akses aktor → validasi domain → patch artikel →
 * entri `editorial-reviews` → entri `audit-logs` → `notifications`. Gagal di langkah mana pun = tidak ada yang tersimpan.
 */
export async function jalankanTransisi({
  req,
  idArtikel,
  ke,
  notes,
  publishAt,
  sistem = false,
  now = new Date(),
}: PermintaanTransisi): Promise<HasilJalankanTransisi> {
  const { payload } = req
  const id = Number(idArtikel)
  if (!Number.isInteger(id) || id <= 0) {
    return { ok: false, kode: 'tidak_ditemukan', reason: 'Artikel tidak ditemukan.' }
  }
  const aktor = sistem ? SISTEM : ((req.user as AktorTransisi | null) ?? null)
  if (!aktor)
    return { ok: false, kode: 'sesi', reason: 'Masuk dulu untuk mengubah status artikel.' }

  const transaksiBaru = await initTransaction(req)
  try {
    await kunciArtikel(req, id)
    // Dibaca dengan hak akses aktor: artikel privat milik orang lain = 404, tanpa bocor bahwa ia ada.
    const artikel = await payload.findByID({
      collection: 'articles',
      id,
      depth: 0,
      overrideAccess: sistem,
      user: sistem ? undefined : req.user,
      req,
      disableErrors: true,
    })
    if (!artikel) {
      if (transaksiBaru) await killTransaction(req)
      return { ok: false, kode: 'tidak_ditemukan', reason: 'Artikel tidak ditemukan.' }
    }

    const hasil = applyTransition(artikel as ArtikelTransisi, aktor, ke, now, { notes, publishAt })
    if (!hasil.ok) {
      if (transaksiBaru) await killTransaction(req)
      return hasil
    }

    // overrideAccess: field status/jadwal terkunci untuk semua peran; validasi sudah di domain.
    const baru = await payload.update({
      collection: 'articles',
      id,
      data: hasil.patch,
      depth: 0,
      overrideAccess: true,
      // Menandai perubahan status sah; hook Articles mengunci status untuk update lain.
      context: { transisi: true },
      req,
    })
    await payload.create({
      collection: 'editorial-reviews',
      data: {
        article: id,
        actor: hasil.review.actor === null ? null : Number(hasil.review.actor),
        fromStatus: hasil.review.fromStatus,
        toStatus: hasil.review.toStatus,
        notes: hasil.review.notes,
      },
      overrideAccess: true,
      req,
    })
    await payload.create({
      collection: 'audit-logs',
      data: {
        actor: hasil.audit.actor === null ? null : Number(hasil.audit.actor),
        action: hasil.audit.action,
        entityType: hasil.audit.entityType,
        entityId: hasil.audit.entityId,
        meta: hasil.audit.meta,
      },
      overrideAccess: true,
      req,
    })

    await buatNotifikasi(
      req,
      { id, title: artikel.title, author: artikel.author },
      ke,
      hasil.review.notes,
      hasil.review.actor === null ? null : Number(hasil.review.actor),
    )

    if (transaksiBaru) await commitTransaction(req)
    // Hook afterChange sudah merevalidasi, tetapi sebelum commit; ulangi agar render berikutnya
    // pasti membaca data yang sudah tersimpan.
    revalidasiKonten('transisi-artikel')
    return {
      ok: true,
      artikel: {
        id: baru.id,
        status: baru.status,
        publishAt: baru.publishAt,
        publishedAt: baru.publishedAt,
      },
    }
  } catch (err) {
    if (transaksiBaru) await killTransaction(req)
    throw err
  }
}
