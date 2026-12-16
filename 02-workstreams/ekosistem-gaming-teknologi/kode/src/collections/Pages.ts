import type { CollectionConfig } from 'payload'

import { bacaPublished, kelolaAdminPlus } from '@/access/perusahaan'
import { hookSlugUnik } from '@/lib/slug-unik'
import { hookRevalidasiHapus, hookRevalidasiUbah } from '@/lib/revalidasi'
import { hookAuditHapus } from '@/lib/audit'

/**
 * Halaman statis dari CMS. Situs hanya punya route untuk slug di `SLUG_HALAMAN`
 * (src/lib/perusahaan/halaman.ts); halaman lain tidak punya URL publik.
 */
export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Halaman', plural: 'Halaman' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'published'],
    description:
      'Slug yang punya URL: tentang, kebijakan-privasi, syarat, kebijakan-editorial, kebijakan-iklan.',
  },
  access: {
    read: bacaPublished,
    create: kelolaAdminPlus,
    update: kelolaAdminPlus,
    delete: kelolaAdminPlus,
  },
  hooks: {
    beforeValidate: [hookSlugUnik('pages', 'slug', 'title')],
    afterChange: [hookRevalidasiUbah],
    afterDelete: [hookAuditHapus, hookRevalidasiHapus],
  },
  fields: [
    { name: 'title', label: 'Judul', type: 'text', required: true, maxLength: 100 },
    { name: 'slug', type: 'text', unique: true, index: true, admin: { position: 'sidebar' } },
    { name: 'body', label: 'Isi', type: 'richText' },
    {
      name: 'seo',
      type: 'group',
      fields: [
        { name: 'title', type: 'text', maxLength: 70 },
        { name: 'description', type: 'textarea', maxLength: 160 },
      ],
    },
    {
      name: 'published',
      label: 'Tampil di situs',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: { position: 'sidebar' },
    },
  ],
}
