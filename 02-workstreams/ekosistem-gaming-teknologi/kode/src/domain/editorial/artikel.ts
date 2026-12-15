import type { Where } from 'payload'

/** Status artikel (TDD §6.1). Hanya berubah lewat transisi (`./transisi.ts`). */
export const STATUS_ARTIKEL = [
  'draft',
  'submitted',
  'in_review',
  'revision_requested',
  'rejected',
  'approved',
  'scheduled',
  'published',
  'archived',
] as const
export type StatusArtikel = (typeof STATUS_ARTIKEL)[number]

/** Label status untuk admin dan dashboard. */
export const LABEL_STATUS: Record<StatusArtikel, string> = {
  draft: 'Draf',
  submitted: 'Dikirim ke editor',
  in_review: 'Sedang direview',
  revision_requested: 'Perlu revisi',
  rejected: 'Ditolak',
  approved: 'Disetujui',
  scheduled: 'Terjadwal',
  published: 'Terbit',
  archived: 'Diarsipkan',
}

export const OPSI_STATUS = STATUS_ARTIKEL.map((s) => ({ label: LABEL_STATUS[s], value: s }))

/** Status tempat contributor masih boleh mengubah isi artikelnya sendiri (TDD §5.2). */
export const STATUS_BOLEH_DIUBAH_PENULIS: StatusArtikel[] = ['draft', 'revision_requested']

const KATA_PER_MENIT = 200

/** Mengambil teks polos dari state Lexical (rekursif). Nilai rusak menghasilkan string kosong. */
export function teksDariLexical(state: unknown): string {
  const potongan: string[] = []
  const jelajah = (node: unknown) => {
    if (!node || typeof node !== 'object') return
    const n = node as { text?: unknown; children?: unknown }
    if (typeof n.text === 'string') potongan.push(n.text)
    if (Array.isArray(n.children)) n.children.forEach(jelajah)
  }
  if (state && typeof state === 'object') jelajah((state as { root?: unknown }).root)
  return potongan.join(' ').replace(/\s+/g, ' ').trim()
}

/** Waktu baca dalam menit (200 kata/menit, dibulatkan ke atas, minimal 1). */
export function hitungWaktuBaca(body: unknown): number {
  const teks = teksDariLexical(body)
  const jumlahKata = teks ? teks.split(' ').length : 0
  return Math.max(1, Math.ceil(jumlahKata / KATA_PER_MENIT))
}

interface ArtikelVisibilitas {
  status?: StatusArtikel | null
  publishAt?: string | null
}

/** Aturan visibilitas publik (TDD §6.1): published, atau scheduled yang publishAt-nya sudah lewat. */
export function bolehTampilPublik(a: ArtikelVisibilitas, sekarang: Date): boolean {
  if (a.status === 'published') return true
  if (a.status === 'scheduled' && a.publishAt) {
    return new Date(a.publishAt).getTime() <= sekarang.getTime()
  }
  return false
}

/** Versi query dari `bolehTampilPublik`, untuk akses `read` dan daftar artikel publik. */
export function wherePublik(sekarang: Date): Where {
  return {
    or: [
      { status: { equals: 'published' } },
      {
        and: [
          { status: { equals: 'scheduled' } },
          { publishAt: { less_than_equal: sekarang.toISOString() } },
        ],
      },
    ],
  }
}
