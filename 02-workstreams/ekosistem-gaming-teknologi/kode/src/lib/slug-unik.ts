import type { CollectionSlug, PayloadRequest } from 'payload'

import { buatSlug } from './slug'

interface OpsiSlugUnik {
  req: PayloadRequest
  collection: CollectionSlug
  field: string
  /** Teks sumber slug (slug isian user, atau judul/nama bila kosong). */
  sumber: string
  /** ID dokumen yang sedang diubah, agar tidak bentrok dengan dirinya sendiri. */
  kecualiId?: number | string | null
}

/**
 * Slug unik di satu koleksi: nama kembar wajar terjadi, jadi diberi sufiks -2, -3, ...
 * Mengembalikan string kosong bila sumber tidak menghasilkan slug.
 */
export async function buatSlugUnik({
  req,
  collection,
  field,
  sumber,
  kecualiId,
}: OpsiSlugUnik): Promise<string> {
  const dasar = buatSlug(sumber)
  if (!dasar) return ''
  let kandidat = dasar
  for (let n = 2; ; n++) {
    const { totalDocs } = await req.payload.count({
      collection,
      req,
      overrideAccess: true,
      where: {
        [field]: { equals: kandidat },
        ...(kecualiId != null && { id: { not_equals: kecualiId } }),
      },
    })
    if (totalDocs === 0) return kandidat
    kandidat = `${dasar}-${n}`
  }
}

/** Hook beforeValidate siap pakai: isi `field` dari dirinya sendiri atau dari `fieldSumber`. */
export const hookSlugUnik =
  (collection: CollectionSlug, field: string, fieldSumber: string) =>
  async ({
    data,
    originalDoc,
    req,
  }: {
    data?: Record<string, unknown>
    originalDoc?: { id?: number | string } & Record<string, unknown>
    req: PayloadRequest
  }) => {
    if (!data) return data
    const sumber = String(
      data[field] || originalDoc?.[field] || data[fieldSumber] || originalDoc?.[fieldSumber] || '',
    )
    const slug = await buatSlugUnik({ req, collection, field, sumber, kecualiId: originalDoc?.id })
    if (slug) data[field] = slug
    return data
  }
