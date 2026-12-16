import { APIError, type CollectionConfig } from 'payload'

import { bacaPublik, kelolaEditorPlus } from '@/access/editorial'
import { hookSlugUnik } from '@/lib/slug-unik'
import { hookAuditHapus } from '@/lib/audit'
import { hookRevalidasiHapus, hookRevalidasiUbah } from '@/lib/revalidasi'

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: 'Kategori', plural: 'Kategori' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'slug', 'order'] },
  defaultSort: 'order',
  access: {
    read: bacaPublik,
    create: kelolaEditorPlus,
    update: kelolaEditorPlus,
    delete: kelolaEditorPlus,
  },
  hooks: {
    afterChange: [hookRevalidasiUbah],
    afterDelete: [hookAuditHapus, hookRevalidasiHapus],
    beforeValidate: [hookSlugUnik('categories', 'slug', 'name')],
    beforeDelete: [
      // Kategori yang masih dipakai artikel tidak boleh dihapus (TDD §4.2, restrict).
      async ({ id, req }) => {
        const { totalDocs } = await req.payload.count({
          collection: 'articles',
          req,
          overrideAccess: true,
          where: { category: { equals: id } },
        })
        if (totalDocs > 0) {
          throw new APIError(
            `Kategori masih dipakai ${totalDocs} artikel. Pindahkan artikelnya dulu.`,
            409,
          )
        }
      },
    ],
  },
  fields: [
    { name: 'name', label: 'Nama', type: 'text', required: true, maxLength: 60 },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: { description: 'Otomatis dari nama bila dikosongkan.' },
    },
    { name: 'description', label: 'Deskripsi', type: 'textarea', maxLength: 300 },
    { name: 'order', label: 'Urutan', type: 'number', defaultValue: 0, index: true },
  ],
}
