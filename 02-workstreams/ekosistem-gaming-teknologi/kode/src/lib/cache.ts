import { unstable_cache } from 'next/cache'

/**
 * Satu tag untuk semua data publik dari CMS. Setiap perubahan konten publik menghapus seluruh
 * cache ini (lihat `src/lib/revalidasi.ts`). Sengaja dibuat kasar: konten berubah jarang, dan
 * tag tunggal menghindari bug ketergantungan yang terlewat (mis. nama kategori di kartu artikel).
 */
export const TAG_KONTEN = 'konten'

/** Batas umur cache. Menjamin artikel terjadwal muncul paling lambat 60 detik setelah waktunya. */
export const REVALIDATE_DETIK = 60

/**
 * Bungkus query publik dengan data cache Next. Argumen ikut menjadi kunci cache, jadi hanya
 * berikan argumen kecil (slug, id, nomor halaman). Di Vitest tidak ada runtime Next: langsung.
 */
export function denganCache<A extends unknown[], R>(
  kunci: string,
  fn: (...args: A) => Promise<R>,
): (...args: A) => Promise<R> {
  if (process.env.VITEST) return fn
  return unstable_cache(fn, ['situs', kunci], { tags: [TAG_KONTEN], revalidate: REVALIDATE_DETIK })
}
