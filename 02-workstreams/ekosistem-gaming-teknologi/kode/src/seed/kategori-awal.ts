import type { Payload } from 'payload'

/** 10 kategori awal dari dokumen induk §1.6. Nama mengikuti dokumen (bahasa Inggris). */
export const KATEGORI_AWAL = [
  'Gaming News',
  'Mobile Gaming',
  'PC & Console',
  'Roblox',
  'Game Reviews',
  'Game Releases',
  'Technology',
  'Applications',
  'AI & Innovation',
  'Tips & Guides',
] as const

/** Idempoten: membuat kategori yang belum ada (dicocokkan lewat nama). Mengembalikan semua kategori awal. */
export async function pastikanKategoriAwal(payload: Payload) {
  const hasil = []
  for (const [i, name] of KATEGORI_AWAL.entries()) {
    const ada = await payload.find({
      collection: 'categories',
      overrideAccess: true,
      where: { name: { equals: name } },
      limit: 1,
    })
    hasil.push(
      ada.docs[0] ??
        (await payload.create({
          collection: 'categories',
          overrideAccess: true,
          data: { name, order: i + 1 },
        })),
    )
  }
  return hasil
}
