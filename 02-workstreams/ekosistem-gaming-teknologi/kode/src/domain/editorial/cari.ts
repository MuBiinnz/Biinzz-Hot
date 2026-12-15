import type { Where } from 'payload'

export const PANJANG_MIN_KUERI = 2
export const PANJANG_MAKS_KUERI = 100

/**
 * Kueri pencarian dari URL: dipangkas, spasi beruntun dirapatkan, dipotong ke panjang maksimum.
 * Kueri kosong atau terlalu pendek = `null` (halaman menampilkan form, bukan semua artikel).
 */
export function normalisasiKueri(nilai: string | string[] | undefined): string | null {
  const teks = (Array.isArray(nilai) ? nilai[0] : nilai) ?? ''
  const rapi = teks.replace(/\s+/g, ' ').trim().slice(0, PANJANG_MAKS_KUERI).trim()
  return rapi.length >= PANJANG_MIN_KUERI ? rapi : null
}

/** Pencarian MVP (TDD A5): judul atau ringkasan, tanpa beda huruf besar/kecil. */
export function whereCari(kueri: string): Where {
  return { or: [{ title: { like: kueri } }, { excerpt: { like: kueri } }] }
}
