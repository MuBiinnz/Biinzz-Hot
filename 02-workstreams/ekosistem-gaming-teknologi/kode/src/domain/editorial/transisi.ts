import type { Peran, StatusPengguna } from '@/access/peran'

import { teksDariLexical, type StatusArtikel } from './artikel'

/**
 * State machine status artikel (TDD §6.1). Modul murni: tanpa Payload, tanpa I/O.
 * Endpoint transisi (EDT-03) memanggil `applyTransition`, lalu menyimpan patch, entri review,
 * dan entri audit dalam satu transaksi.
 */

export interface AktorTransisi {
  id: number | string
  role?: Peran | null
  status?: StatusPengguna | null
}

/** Aktor untuk job penjadwalan. Hanya boleh menerbitkan artikel terjadwal yang waktunya tiba. */
export const SISTEM = Symbol('sistem')

type Relasi = number | string | { id: number | string } | null | undefined

export interface ArtikelTransisi {
  id: number | string
  status: StatusArtikel
  author?: Relasi
  title?: string | null
  slug?: string | null
  excerpt?: string | null
  body?: unknown
  category?: Relasi
  featuredImage?: Relasi
  publishAt?: string | null
  publishedAt?: string | null
}

export interface OpsiTransisi {
  notes?: string | null
  publishAt?: string | null
}

/**
 * Jenis penolakan, untuk dipetakan ke status HTTP oleh endpoint:
 * `sesi` 401, `wewenang` 403, `tidak_sah` 409 (status sekarang tidak mengizinkan), `syarat` 422.
 */
export type KodeTolak = 'sesi' | 'wewenang' | 'tidak_sah' | 'syarat'

export type Tolak = { ok: false; kode: KodeTolak; reason: string }

export type HasilCek = { ok: true } | Tolak

export interface PatchArtikel {
  status: StatusArtikel
  publishAt?: string | null
  publishedAt?: string | null
}

export interface EntriReview {
  article: number | string
  actor: number | string | null
  fromStatus: StatusArtikel
  toStatus: StatusArtikel
  notes: string | null
}

export interface EntriAudit {
  actor: number | string | null
  action: 'artikel.transisi'
  entityType: 'articles'
  entityId: string
  meta: { dari: StatusArtikel; ke: StatusArtikel; publishAt?: string }
}

export type HasilTransisi =
  { ok: true; patch: PatchArtikel; review: EntriReview; audit: EntriAudit } | Tolak

export const CATATAN_MAKS = 2000

type Siapa = 'pemilik' | 'editor' | 'admin'
type Syarat = 'lengkap' | 'catatan' | 'jadwalMasaDepan' | 'jadwalTiba'

interface Aturan {
  dari: StatusArtikel
  ke: StatusArtikel
  /** Peran minimum. 'pemilik' berarti pemilik artikel ATAU editor+. */
  siapa: Siapa
  syarat?: Syarat
  /** Job penjadwalan boleh menjalankan transisi ini. */
  sistem?: boolean
}

const ATURAN: readonly Aturan[] = [
  { dari: 'draft', ke: 'submitted', siapa: 'pemilik', syarat: 'lengkap' },
  { dari: 'submitted', ke: 'in_review', siapa: 'editor' },
  { dari: 'in_review', ke: 'revision_requested', siapa: 'editor', syarat: 'catatan' },
  { dari: 'in_review', ke: 'rejected', siapa: 'editor', syarat: 'catatan' },
  { dari: 'in_review', ke: 'approved', siapa: 'editor' },
  { dari: 'revision_requested', ke: 'submitted', siapa: 'pemilik', syarat: 'lengkap' },
  { dari: 'approved', ke: 'scheduled', siapa: 'editor', syarat: 'jadwalMasaDepan' },
  { dari: 'approved', ke: 'published', siapa: 'editor' },
  { dari: 'scheduled', ke: 'published', siapa: 'editor', syarat: 'jadwalTiba', sistem: true },
  { dari: 'scheduled', ke: 'approved', siapa: 'editor' },
  { dari: 'published', ke: 'archived', siapa: 'editor' },
  { dari: 'archived', ke: 'published', siapa: 'admin' },
]

const EDITOR_PLUS: readonly Peran[] = ['super-admin', 'admin', 'editor']
const ADMIN_PLUS: readonly Peran[] = ['super-admin', 'admin']

const idRelasi = (r: Relasi): string | null => {
  if (r == null) return null
  return String(typeof r === 'object' ? r.id : r)
}

const tolak = (reason: string, kode: KodeTolak = 'syarat'): Tolak => ({ ok: false, kode, reason })

function bolehOleh(
  aturan: Aturan,
  artikel: ArtikelTransisi,
  aktor: AktorTransisi | typeof SISTEM,
): boolean {
  if (aktor === SISTEM) return aturan.sistem === true
  if (aktor.status === 'nonaktif' || !aktor.role) return false
  if (aturan.siapa === 'admin') return ADMIN_PLUS.includes(aktor.role)
  if (EDITOR_PLUS.includes(aktor.role)) return true
  return aturan.siapa === 'pemilik' && idRelasi(artikel.author) === String(aktor.id)
}

const waktu = (nilai: string | null | undefined): number | null => {
  if (!nilai) return null
  const t = new Date(nilai).getTime()
  return Number.isNaN(t) ? null : t
}

function cekSyarat(
  syarat: Syarat | undefined,
  artikel: ArtikelTransisi,
  now: Date,
  opsi: OpsiTransisi,
): HasilCek {
  switch (syarat) {
    case 'lengkap': {
      const kurang = [
        !artikel.title?.trim() && 'judul',
        !artikel.slug?.trim() && 'slug',
        !artikel.excerpt?.trim() && 'ringkasan',
        !teksDariLexical(artikel.body) && 'isi',
        idRelasi(artikel.category) === null && 'kategori',
        idRelasi(artikel.featuredImage) === null && 'gambar utama',
      ].filter(Boolean)
      return kurang.length
        ? tolak(`Lengkapi dulu sebelum dikirim: ${kurang.join(', ')}.`)
        : { ok: true }
    }
    case 'catatan': {
      const notes = opsi.notes?.trim()
      if (!notes) return tolak('Catatan wajib diisi untuk transisi ini.')
      if (notes.length > CATATAN_MAKS) return tolak(`Catatan maksimal ${CATATAN_MAKS} karakter.`)
      return { ok: true }
    }
    case 'jadwalMasaDepan': {
      const t = waktu(opsi.publishAt)
      if (t === null) return tolak('Isi jadwal terbit yang valid.')
      if (t <= now.getTime()) return tolak('Jadwal terbit harus di masa depan.')
      return { ok: true }
    }
    case 'jadwalTiba': {
      const t = waktu(artikel.publishAt)
      if (t === null || t > now.getTime()) return tolak('Jadwal terbit artikel ini belum tiba.')
      return { ok: true }
    }
    default:
      return { ok: true }
  }
}

/** Apakah `aktor` boleh memindahkan `artikel` ke status `ke` saat `now`. */
export function canTransition(
  artikel: ArtikelTransisi,
  aktor: AktorTransisi | typeof SISTEM | null | undefined,
  ke: StatusArtikel,
  now: Date,
  opsi: OpsiTransisi = {},
): HasilCek {
  if (!aktor) return tolak('Masuk dulu untuk mengubah status artikel.', 'sesi')
  const aturan = ATURAN.find((a) => a.dari === artikel.status && a.ke === ke)
  if (!aturan)
    return tolak(`Status tidak bisa berpindah dari ${artikel.status} ke ${ke}.`, 'tidak_sah')
  if (!bolehOleh(aturan, artikel, aktor))
    return tolak('Anda tidak berwenang melakukan transisi ini.', 'wewenang')
  return cekSyarat(aturan.syarat, artikel, now, opsi)
}

function buatPatch(
  artikel: ArtikelTransisi,
  ke: StatusArtikel,
  now: Date,
  opsi: OpsiTransisi,
): PatchArtikel {
  const dari = artikel.status
  if (ke === 'scheduled') {
    const jadwal = new Date(opsi.publishAt as string).toISOString()
    return { status: ke, publishAt: jadwal, publishedAt: jadwal }
  }
  if (dari === 'scheduled' && ke === 'approved')
    return { status: ke, publishAt: null, publishedAt: null }
  if (dari === 'scheduled' && ke === 'published') {
    return { status: ke, publishedAt: new Date(artikel.publishAt as string).toISOString() }
  }
  if (dari === 'approved' && ke === 'published')
    return { status: ke, publishedAt: now.toISOString() }
  return { status: ke }
}

/**
 * Validasi lalu hitung efek transisi: patch artikel, entri `editorial-reviews`, entri `audit-logs`.
 * Tidak menyimpan apa pun.
 */
export function applyTransition(
  artikel: ArtikelTransisi,
  aktor: AktorTransisi | typeof SISTEM | null | undefined,
  ke: StatusArtikel,
  now: Date,
  opsi: OpsiTransisi = {},
): HasilTransisi {
  const cek = canTransition(artikel, aktor, ke, now, opsi)
  if (!cek.ok) return cek

  const patch = buatPatch(artikel, ke, now, opsi)
  const idAktor = aktor === SISTEM || !aktor ? null : aktor.id
  const meta: EntriAudit['meta'] = { dari: artikel.status, ke }
  if (ke === 'scheduled' && patch.publishAt) meta.publishAt = patch.publishAt

  return {
    ok: true,
    patch,
    review: {
      article: artikel.id,
      actor: idAktor,
      fromStatus: artikel.status,
      toStatus: ke,
      notes: opsi.notes?.trim() || null,
    },
    audit: {
      actor: idAktor,
      action: 'artikel.transisi',
      entityType: 'articles',
      entityId: String(artikel.id),
      meta,
    },
  }
}

/**
 * Status tujuan yang boleh ditawarkan ke `aktor` (untuk tombol di admin, EDT-04).
 * Hanya memeriksa status asal dan peran; syarat isi/catatan/jadwal diperiksa saat dijalankan.
 */
export function daftarTransisi(artikel: ArtikelTransisi, aktor: AktorTransisi): StatusArtikel[] {
  return ATURAN.filter((a) => a.dari === artikel.status && bolehOleh(a, artikel, aktor)).map(
    (a) => a.ke,
  )
}
