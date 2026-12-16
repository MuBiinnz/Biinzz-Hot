import type { CollectionConfig } from 'payload'

import { bacaPublished, kelolaAdminPlus } from '@/access/perusahaan'
import { hookSlugUnik } from '@/lib/slug-unik'
import { hookRevalidasiHapus, hookRevalidasiUbah } from '@/lib/revalidasi'
import { hookAuditHapus } from '@/lib/audit'

export const Services: CollectionConfig = {
  slug: 'services',
  labels: { singular: 'Layanan', plural: 'Layanan' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'order', 'published'] },
  defaultSort: 'order',
  access: {
    read: bacaPublished,
    create: kelolaAdminPlus,
    update: kelolaAdminPlus,
    delete: kelolaAdminPlus,
  },
  hooks: {
    beforeValidate: [hookSlugUnik('services', 'slug', 'title')],
    afterChange: [hookRevalidasiUbah],
    afterDelete: [hookAuditHapus, hookRevalidasiHapus],
  },
  fields: [
    { name: 'title', label: 'Nama layanan', type: 'text', required: true, maxLength: 80 },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: { position: 'sidebar', description: 'Otomatis dari nama bila dikosongkan.' },
    },
    { name: 'summary', label: 'Ringkasan', type: 'textarea', required: true, maxLength: 240 },
    { name: 'body', label: 'Penjelasan', type: 'richText' },
    {
      name: 'order',
      label: 'Urutan',
      type: 'number',
      defaultValue: 0,
      index: true,
      admin: { position: 'sidebar' },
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
