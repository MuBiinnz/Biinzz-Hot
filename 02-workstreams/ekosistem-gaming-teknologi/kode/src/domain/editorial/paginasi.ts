/** Jumlah artikel per halaman daftar (backlog PUB-02). */
export const UKURAN_HALAMAN = 12

const HALAMAN_MAKS = 10_000

/** Nomor halaman dari query string. Nilai tidak valid jatuh ke halaman 1, tanpa error. */
export function parseHalaman(nilai: string | string[] | undefined): number {
  const teks = Array.isArray(nilai) ? nilai[0] : nilai
  if (!teks || !/^[1-9]\d{0,4}$/.test(teks)) return 1
  const n = Number(teks)
  return n <= HALAMAN_MAKS ? n : 1
}
