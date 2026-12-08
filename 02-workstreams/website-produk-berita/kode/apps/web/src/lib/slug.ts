import type { CollectionSlug, Field, FieldHook } from 'payload'

export function buatSlug(teks: string): string {
  return teks
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const buatHook =
  (sumber: string): FieldHook =>
  async ({ value, siblingData, originalDoc, collection, req }) => {
    const mentah = typeof value === 'string' && value ? value : originalDoc?.slug || siblingData?.[sumber]
    if (typeof mentah !== 'string') return value
    const dasar = buatSlug(mentah)
    if (!dasar || !collection) return value

    for (let n = 1; ; n++) {
      const calon = n === 1 ? dasar : `${dasar}-${n}`
      const bentrok = await req.payload.count({
        collection: collection.slug as CollectionSlug,
        where: {
          slug: { equals: calon },
          ...(originalDoc?.id ? { id: { not_equals: originalDoc.id } } : {}),
        },
        overrideAccess: true,
        req,
      })
      if (bentrok.totalDocs === 0) return calon
    }
  }

export const fieldSlug = (sumber: string): Field => ({
  name: 'slug',
  type: 'text',
  unique: true,
  index: true,
  admin: { position: 'sidebar', description: 'Diisi otomatis dari judul/nama bila kosong.' },
  hooks: { beforeValidate: [buatHook(sumber)] },
})
