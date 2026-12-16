import type { CollectionConfig } from 'payload'

import { bacaPublished, kelolaAdminPlus } from '@/access/perusahaan'
import { hookSlugUnik } from '@/lib/slug-unik'
import { validasiUrlHttp } from '@/lib/url'
import { hookRevalidasiHapus, hookRevalidasiUbah } from '@/lib/revalidasi'
import { hookAuditHapus } from '@/lib/audit'

export const PortfolioItems: CollectionConfig = {
  slug: 'portfolio-items',
  labels: { singular: 'Portofolio', plural: 'Portofolio' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'category', 'order', 'published'] },
  defaultSort: 'order',
  access: {
    read: bacaPublished,
    create: kelolaAdminPlus,
    update: kelolaAdminPlus,
    delete: kelolaAdminPlus,
  },
  hooks: {
    beforeValidate: [hookSlugUnik('portfolio-items', 'slug', 'title')],
    afterChange: [hookRevalidasiUbah],
    afterDelete: [hookAuditHapus, hookRevalidasiHapus],
  },
  fields: [
    { name: 'title', label: 'Judul proyek', type: 'text', required: true, maxLength: 100 },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: { position: 'sidebar', description: 'Otomatis dari judul bila dikosongkan.' },
    },
    {
      name: 'category',
      label: 'Jenis proyek',
      type: 'text',
      maxLength: 60,
      admin: { description: 'Mis. Company profile, Toko online, Aplikasi mobile.' },
    },
    { name: 'description', label: 'Deskripsi', type: 'textarea', required: true, maxLength: 1000 },
    {
      name: 'images',
      label: 'Gambar',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      maxRows: 8,
    },
    {
      name: 'url',
      label: 'Tautan proyek',
      type: 'text',
      validate: validasiUrlHttp,
      admin: { description: 'Opsional. Harus diawali https:// atau http://' },
    },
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
