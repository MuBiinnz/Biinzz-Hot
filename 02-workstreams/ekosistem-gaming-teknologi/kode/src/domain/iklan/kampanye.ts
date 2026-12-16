import { bolehKelolaIklan } from '@/access/iklan'

import { totalLunas, type Pembayaran, type StatusKampanye } from './konstanta'

/**
 * State machine status kampanye (TDD §6.2). Modul murni: tanpa Payload, tanpa I/O.
 * Endpoint transisi menyimpan patch + entri audit dalam satu transaksi.
 */

/** Aktor untuk job perapian status (scheduled → active → completed). */
export const SISTEM_IKLAN = Symbol('sistem-iklan')

export type AktorKampanye =
  | {
      id: number | string
      role?: string | null
      status?: string | null
      canManageAds?: boolean | null
    }
  | typeof SISTEM_IKLAN

type Relasi = number | string | { id: number | string } | null | undefined

export interface KampanyeTransisi {
  id: number | string
  status: StatusKampanye
  startAt?: string | null
  endAt?: string | null
  agreedPrice?: number | null
  payments?: readonly Pembayaran[] | null
  slots?: readonly Relasi[] | null
}

export interface OpsiTransisiKampanye {
  reason?: string | null
  /** Jadwalkan walau pembayaran lunas belum mencapai harga (wajib dengan alasan). */
  override?: boolean
}

export type KodeTolakKampanye = 'sesi' | 'wewenang' | 'tidak_sah' | 'syarat'
type Tolak = { ok: false; kode: KodeTolakKampanye; reason: string }

export interface PatchKampanye {
  status: StatusKampanye
  statusReason: string | null
}

export interface AuditKampanye {
  actor: number | string | null
  action: 'kampanye.transisi'
  entityType: 'campaigns'
  entityId: string
  meta: {
    dari: StatusKampanye
    ke: StatusKampanye
    alasan?: string
    override?: true
    totalLunas?: number
    agreedPrice?: number
  }
}

export type HasilTransisiKampanye = { ok: true; patch: PatchKampanye; audit: AuditKampanye } | Tolak

export const ALASAN_MAKS = 500

type Syarat = 'slot' | 'alasan' | 'bayar' | 'mulai' | 'selesai' | 'periodeBerjalan'

interface Aturan {
  dari: readonly StatusKampanye[]
  ke: StatusKampanye
  syarat?: Syarat
  /** Job perapian boleh menjalankan transisi ini. */
  sistem?: boolean
}

const BISA_DITOLAK: readonly StatusKampanye[] = [
  'draft',
  'submitted',
  'under_review',
  'awaiting_payment',
  'scheduled',
  'active',
  'paused',
]

const ATURAN: readonly Aturan[] = [
  { dari: ['draft'], ke: 'submitted', syarat: 'slot' },
  { dari: ['submitted'], ke: 'under_review' },
  { dari: ['under_review'], ke: 'awaiting_payment' },
  { dari: ['awaiting_payment'], ke: 'scheduled', syarat: 'bayar' },
  { dari: ['scheduled'], ke: 'active', syarat: 'mulai', sistem: true },
  { dari: ['scheduled', 'active', 'paused'], ke: 'completed', syarat: 'selesai', sistem: true },
  { dari: ['active'], ke: 'paused', syarat: 'alasan' },
  { dari: ['paused'], ke: 'active', syarat: 'periodeBerjalan' },
  { dari: BISA_DITOLAK, ke: 'rejected', syarat: 'alasan' },
  { dari: [...BISA_DITOLAK, 'rejected'], ke: 'cancelled', syarat: 'alasan' },
]

const tolak = (reason: string, kode: KodeTolakKampanye = 'syarat'): Tolak => ({
  ok: false,
  kode,
  reason,
})

const waktu = (v: string | null | undefined): number | null => {
  if (!v) return null
  const t = new Date(v).getTime()
  return Number.isNaN(t) ? null : t
}

const rupiah = (n: number) => `Rp${n.toLocaleString('id-ID')}`

function cekSyarat(
  syarat: Syarat | undefined,
  k: KampanyeTransisi,
  now: Date,
  opsi: OpsiTransisiKampanye,
): { ok: true } | Tolak {
  const t = now.getTime()
  const mulai = waktu(k.startAt)
  const selesai = waktu(k.endAt)
  const alasan = opsi.reason?.trim() ?? ''
  if (alasan.length > ALASAN_MAKS) return tolak(`Alasan maksimal ${ALASAN_MAKS} karakter.`)
  switch (syarat) {
    case 'slot':
      return (k.slots ?? []).length > 0
        ? { ok: true }
        : tolak('Pilih minimal satu slot tayang sebelum diajukan.')
    case 'alasan':
      return alasan ? { ok: true } : tolak('Alasan wajib diisi untuk transisi ini.')
    case 'bayar': {
      if (selesai === null || selesai <= t)
        return tolak('Periode kampanye sudah lewat. Ubah tanggal selesai dulu.')
      const lunas = totalLunas(k.payments)
      const harga = k.agreedPrice ?? 0
      if (lunas >= harga) return { ok: true }
      if (opsi.override && alasan) return { ok: true }
      return tolak(
        `Pembayaran lunas ${rupiah(lunas)} belum mencapai harga ${rupiah(harga)}. ` +
          'Catat pembayaran, atau jadwalkan dengan override dan alasan.',
      )
    }
    case 'mulai':
      if (mulai === null || mulai > t) return tolak('Tanggal mulai kampanye belum tiba.')
      if (selesai !== null && selesai <= t) return tolak('Periode kampanye sudah berakhir.')
      return { ok: true }
    case 'selesai':
      return selesai !== null && selesai <= t
        ? { ok: true }
        : tolak('Kampanye belum melewati tanggal selesai.')
    case 'periodeBerjalan':
      return mulai !== null && selesai !== null && mulai <= t && t < selesai
        ? { ok: true }
        : tolak('Kampanye hanya bisa dilanjutkan selama periodenya berjalan.')
    default:
      return { ok: true }
  }
}

const bolehOleh = (aturan: Aturan, aktor: AktorKampanye) =>
  aktor === SISTEM_IKLAN ? aturan.sistem === true : bolehKelolaIklan(aktor)

/** Apakah `aktor` boleh memindahkan kampanye `k` ke status `ke` saat `now`. */
export function canTransitionKampanye(
  k: KampanyeTransisi,
  aktor: AktorKampanye | null | undefined,
  ke: StatusKampanye,
  now: Date,
  opsi: OpsiTransisiKampanye = {},
): { ok: true } | Tolak {
  if (!aktor) return tolak('Masuk dulu untuk mengubah status kampanye.', 'sesi')
  const aturan = ATURAN.find((a) => a.dari.includes(k.status) && a.ke === ke)
  if (!aturan) return tolak(`Status tidak bisa berpindah dari ${k.status} ke ${ke}.`, 'tidak_sah')
  if (!bolehOleh(aturan, aktor)) return tolak('Anda tidak berwenang mengelola iklan.', 'wewenang')
  return cekSyarat(aturan.syarat, k, now, opsi)
}

/** Validasi lalu hitung efek transisi: patch kampanye + entri audit. Tidak menyimpan apa pun. */
export function applyTransitionKampanye(
  k: KampanyeTransisi,
  aktor: AktorKampanye | null | undefined,
  ke: StatusKampanye,
  now: Date,
  opsi: OpsiTransisiKampanye = {},
): HasilTransisiKampanye {
  const cek = canTransitionKampanye(k, aktor, ke, now, opsi)
  if (!cek.ok) return cek

  const alasan = opsi.reason?.trim() || null
  const lunas = totalLunas(k.payments)
  const harga = k.agreedPrice ?? 0
  const override = ke === 'scheduled' && lunas < harga
  const meta: AuditKampanye['meta'] = { dari: k.status, ke }
  if (alasan) meta.alasan = alasan
  if (ke === 'scheduled') {
    meta.totalLunas = lunas
    meta.agreedPrice = harga
    if (override) meta.override = true
  }
  return {
    ok: true,
    patch: {
      status: ke,
      statusReason: override ? `Override pembayaran: ${alasan}` : alasan,
    },
    audit: {
      actor: aktor === SISTEM_IKLAN || !aktor ? null : aktor.id,
      action: 'kampanye.transisi',
      entityType: 'campaigns',
      entityId: String(k.id),
      meta,
    },
  }
}

const SYARAT_WAKTU: readonly (Syarat | undefined)[] = ['mulai', 'selesai', 'periodeBerjalan']

/**
 * Status tujuan yang boleh ditawarkan ke pengelola iklan (tombol admin). Bila `now` diberikan,
 * transisi yang syaratnya bergantung waktu (tayang, selesai, lanjut) hanya ditawarkan saat waktunya
 * terpenuhi, agar tidak ada tombol yang pasti ditolak. Syarat lain dicek saat dijalankan.
 */
export function daftarTransisiKampanye(
  k: Pick<KampanyeTransisi, 'status' | 'startAt' | 'endAt'>,
  aktor: AktorKampanye,
  now?: Date,
): StatusKampanye[] {
  return ATURAN.filter(
    (a) =>
      a.dari.includes(k.status) &&
      bolehOleh(a, aktor) &&
      (!now ||
        !SYARAT_WAKTU.includes(a.syarat) ||
        cekSyarat(a.syarat, { id: 0, ...k }, now, {}).ok),
  ).map((a) => a.ke)
}

/**
 * Status menurut jam (TDD §6.2): kampanye terjadwal yang periodenya berjalan dihitung `active`, dan
 * yang periodenya lewat dihitung `completed`, walau job perapian belum berjalan.
 */
export function statusEfektif(
  k: Pick<KampanyeTransisi, 'status' | 'startAt' | 'endAt'>,
  now: Date,
): StatusKampanye {
  if (k.status !== 'scheduled' && k.status !== 'active') return k.status
  const t = now.getTime()
  const selesai = waktu(k.endAt)
  if (selesai !== null && t >= selesai) return 'completed'
  const mulai = waktu(k.startAt)
  if (k.status === 'scheduled' && mulai !== null && t >= mulai) return 'active'
  return k.status
}
