import { hitungCtr } from './metrik'

/** WIB = UTC+7, tanpa daylight saving, jadi cukup offset tetap (TDD §6.4: rentang memakai WIB). */
export const ZONA_LAPORAN = 'Asia/Jakarta'
const OFFSET_WIB_MS = 7 * 60 * 60 * 1000
const HARI_MS = 24 * 60 * 60 * 1000
/** Rentang terpanjang satu laporan, agar tabel per hari dan query tetap kecil. */
export const RENTANG_MAKS_HARI = 366

const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/

/** Tanggal kalender WIB (`YYYY-MM-DD`) dari sebuah instan. */
export function tanggalWib(d: Date): string {
  return new Date(d.getTime() + OFFSET_WIB_MS).toISOString().slice(0, 10)
}

/** Instan pukul 00.00 WIB pada tanggal itu, atau `null` bila tanggal tidak sah (mis. 2026-02-30). */
export function awalHariWib(tanggal: string): Date | null {
  if (!POLA_TANGGAL.test(tanggal)) return null
  const utc = new Date(`${tanggal}T00:00:00.000Z`)
  if (Number.isNaN(utc.getTime()) || utc.toISOString().slice(0, 10) !== tanggal) return null
  return new Date(utc.getTime() - OFFSET_WIB_MS)
}

const geserHari = (tanggal: string, n: number) =>
  new Date(Date.parse(`${tanggal}T00:00:00.000Z`) + n * HARI_MS).toISOString().slice(0, 10)

/** Semua tanggal dari `dari` sampai `sampai` (inklusif). */
export function daftarTanggal(dari: string, sampai: string): string[] {
  const hasil: string[] = []
  for (let t = dari; t <= sampai; t = geserHari(t, 1)) hasil.push(t)
  return hasil
}

export interface Rentang {
  dari: string
  sampai: string
  /** Instan awal (inklusif) dan akhir (eksklusif) untuk query. */
  mulai: Date
  akhir: Date
}

export type HasilRentang = { ok: true; rentang: Rentang } | { ok: false; pesan: string }

/**
 * Rentang bawaan: periode kampanye sampai hari ini (yang lebih dulu), dalam tanggal WIB.
 * Kampanye yang belum mulai menghasilkan rentang satu hari di tanggal mulainya.
 */
export function rentangBawaan(
  kampanye: { startAt: string | Date; endAt: string | Date },
  now: Date,
): { dari: string; sampai: string } {
  const mulai = new Date(kampanye.startAt)
  const selesai = new Date(new Date(kampanye.endAt).getTime() - 1)
  const dari = tanggalWib(mulai)
  let sampai = tanggalWib(selesai < now ? selesai : now)
  if (sampai < dari) sampai = dari
  const awalTerjauh = geserHari(sampai, -(RENTANG_MAKS_HARI - 1))
  return { dari: dari < awalTerjauh ? awalTerjauh : dari, sampai }
}

/** Validasi rentang dari query string. Nilai kosong memakai rentang bawaan. */
export function bacaRentang(
  input: { dari?: string | null; sampai?: string | null },
  bawaan: { dari: string; sampai: string },
): HasilRentang {
  const dari = input.dari || bawaan.dari
  const sampai = input.sampai || bawaan.sampai
  const mulai = awalHariWib(dari)
  const awalSampai = awalHariWib(sampai)
  if (!mulai || !awalSampai) return { ok: false, pesan: 'Tanggal harus berformat YYYY-MM-DD.' }
  if (dari > sampai) return { ok: false, pesan: 'Tanggal awal tidak boleh setelah tanggal akhir.' }
  const akhir = new Date(awalSampai.getTime() + HARI_MS)
  if ((akhir.getTime() - mulai.getTime()) / HARI_MS > RENTANG_MAKS_HARI)
    return { ok: false, pesan: `Rentang paling panjang ${RENTANG_MAKS_HARI} hari.` }
  return { ok: true, rentang: { dari, sampai, mulai, akhir } }
}

export type JenisEventLaporan = 'impression' | 'click'

/** Satu baris hasil agregasi DB: jumlah event per creative, slot, tanggal WIB, dan jenis. */
export interface BarisEvent {
  creative: number | null
  slot: number | null
  tanggal: string
  jenis: JenisEventLaporan
  jumlah: number
}

export interface Metrik {
  impresi: number
  klik: number
  /** klik / impresi; 0 bila impresi 0 (UI menampilkan "—"). */
  ctr: number
}

export interface BarisLaporan extends Metrik {
  id: number | null
  nama: string
}

export interface Laporan {
  dari: string
  sampai: string
  total: Metrik
  perCreative: BarisLaporan[]
  perSlot: BarisLaporan[]
  perHari: (Metrik & { tanggal: string })[]
}

type Hitungan = { impresi: number; klik: number }
const kosong = (): Hitungan => ({ impresi: 0, klik: 0 })
const metrik = (h: Hitungan): Metrik => ({ ...h, ctr: hitungCtr(h.klik, h.impresi) })

function tambah(h: Hitungan, b: BarisEvent) {
  if (b.jenis === 'impression') h.impresi += b.jumlah
  else h.klik += b.jumlah
}

function kelompok(
  baris: BarisEvent[],
  kunci: (b: BarisEvent) => number | null,
  dikenal: { id: number; nama: string }[],
  namaTakDikenal: (id: number | null) => string,
): BarisLaporan[] {
  const peta = new Map<number | null, Hitungan>(dikenal.map((d) => [d.id, kosong()]))
  for (const b of baris) {
    const k = kunci(b)
    if (!peta.has(k)) peta.set(k, kosong())
    tambah(peta.get(k)!, b)
  }
  const nama = new Map(dikenal.map((d) => [d.id, d.nama]))
  return [...peta.entries()]
    .map(([id, h]) => ({ id, nama: nama.get(id as number) ?? namaTakDikenal(id), ...metrik(h) }))
    .sort((a, b) => b.impresi - a.impresi || b.klik - a.klik || a.nama.localeCompare(b.nama, 'id'))
}

/**
 * Susun laporan kampanye (TDD §6.4): total, per creative, per slot, per hari (WIB). Creative dan
 * slot kampanye tetap muncul walau belum punya event; setiap hari dalam rentang muncul berurutan.
 */
export function susunLaporan(
  baris: BarisEvent[],
  rentang: { dari: string; sampai: string },
  label: { creative: { id: number; nama: string }[]; slot: { id: number; nama: string }[] },
): Laporan {
  const total = kosong()
  const perHari = new Map(daftarTanggal(rentang.dari, rentang.sampai).map((t) => [t, kosong()]))
  for (const b of baris) {
    tambah(total, b)
    const hari = perHari.get(b.tanggal)
    if (hari) tambah(hari, b)
  }
  return {
    dari: rentang.dari,
    sampai: rentang.sampai,
    total: metrik(total),
    perCreative: kelompok(
      baris,
      (b) => b.creative,
      label.creative,
      (id) => (id == null ? 'Creative terhapus' : `Creative #${id}`),
    ),
    perSlot: kelompok(
      baris,
      (b) => b.slot,
      label.slot,
      (id) => (id == null ? 'Slot terhapus' : `Slot #${id}`),
    ),
    perHari: [...perHari.entries()].map(([tanggal, h]) => ({ tanggal, ...metrik(h) })),
  }
}
