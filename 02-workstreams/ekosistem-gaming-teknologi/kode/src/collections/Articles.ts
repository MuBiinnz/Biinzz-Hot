import type { CollectionConfig, FieldAccess } from 'payload'

import {
  bacaArtikel,
  bacaVersiArtikel,
  buatArtikel,
  fieldEditorPlus,
  hapusArtikel,
  ubahArtikel,
} from '@/access/editorial'
import { isEditorPlus, type PenggunaAkses } from '@/access/peran'
import { OPSI_STATUS, hitungWaktuBaca } from '@/domain/editorial/artikel'
import { hookSlugUnik } from '@/lib/slug-unik'
import { validasiUrlHttp } from '@/lib/url'
import { endpointTransisi } from '@/lib/editorial/endpoint-transisi'
import { hookRevalidasiHapus, hookRevalidasiUbah } from '@/lib/revalidasi'
import { hookAuditHapus } from '@/lib/audit'

const pengguna = (u: unknown) => u as PenggunaAkses | null

/** Field yang hanya boleh berubah lewat endpoint transisi (TDD §5.3). */
const FIELD_TRANSISI = ['status', 'publishAt', 'publishedAt'] as const

const nilai = (v: unknown) => (v == null ? null : String(v))

/**
 * Status dan jadwal hanya berubah lewat endpoint transisi, yang memakai overrideAccess setelah domain
 * memvalidasi. Lewat form admin, REST, atau pulihkan versi, nilai yang BERBEDA ditolak (diabaikan);
 * nilai yang sama tetap lolos agar validasi field wajib tidak gagal.
 */
const hanyaLewatTransisi = (
  field: (typeof FIELD_TRANSISI)[number],
): { create: FieldAccess; update: FieldAccess } => ({
  create: () => false,
  update: ({ siblingData, doc }) => nilai(siblingData?.[field]) === nilai(doc?.[field]),
})

export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: { singular: 'Artikel', plural: 'Artikel' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'author', 'status', 'publishedAt'],
  },
  defaultSort: '-publishedAt',
  // Riwayat revisi = ArticleRevision (TDD §4.1). Status editorial dikelola sendiri, bukan draft Payload.
  versions: { maxPerDoc: 50, drafts: false },
  indexes: [
    { fields: ['status', 'publishedAt'] },
    { fields: ['category', 'status', 'publishedAt'] },
  ],
  endpoints: [endpointTransisi],
  access: {
    read: bacaArtikel,
    readVersions: bacaVersiArtikel,
    create: buatArtikel,
    update: ubahArtikel,
    delete: hapusArtikel,
  },
  hooks: {
    afterChange: [hookRevalidasiUbah],
    afterDelete: [hookAuditHapus, hookRevalidasiHapus],
    beforeValidate: [hookSlugUnik('articles', 'slug', 'title')],
    beforeChange: [
      ({ data, operation, originalDoc, req }) => {
        const u = pengguna(req.user)
        // Pengguna (bukan transisi) tidak bisa mengubah status/jadwal, termasuk lewat pulihkan versi
        // yang membawa status lama dari snapshot.
        if (operation === 'update' && u && !req.context?.transisi && originalDoc) {
          for (const f of FIELD_TRANSISI) data[f] = originalDoc[f]
        }
        // Contributor selalu menulis atas namanya sendiri (TDD §5.2).
        if (operation === 'create' && u && (!isEditorPlus(u) || !data.author)) {
          data.author = u.id
        }
        data.readingTime = hitungWaktuBaca(data.body ?? originalDoc?.body)
        const status = data.status ?? originalDoc?.status
        const publishAt = data.publishAt ?? originalDoc?.publishAt
        if (status === 'scheduled' && publishAt) {
          // Waktu terbit efektif = jadwal, agar urutan daftar publik benar sebelum job merapikan status.
          data.publishedAt = publishAt
        } else if (status === 'published' && !data.publishedAt && !originalDoc?.publishedAt) {
          data.publishedAt = new Date().toISOString()
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'panelTransisi',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: { Field: '/components/admin/PanelTransisi#PanelTransisi' },
      },
    },
    { name: 'title', label: 'Judul', type: 'text', required: true, maxLength: 140 },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: { position: 'sidebar', description: 'Otomatis dari judul bila dikosongkan.' },
    },
    { name: 'excerpt', label: 'Ringkasan', type: 'textarea', maxLength: 300 },
    { name: 'featuredImage', label: 'Gambar utama', type: 'upload', relationTo: 'media' },
    { name: 'body', label: 'Isi', type: 'richText' },
    {
      name: 'sources',
      label: 'Sumber',
      type: 'array',
      fields: [
        { name: 'label', label: 'Nama sumber', type: 'text', required: true, maxLength: 120 },
        { name: 'url', type: 'text', required: true, validate: validasiUrlHttp },
      ],
    },
    {
      name: 'author',
      label: 'Penulis',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      access: { create: fieldEditorPlus, update: fieldEditorPlus },
      admin: { position: 'sidebar' },
    },
    {
      name: 'category',
      label: 'Kategori',
      type: 'relationship',
      relationTo: 'categories',
      admin: { position: 'sidebar' },
    },
    {
      name: 'tags',
      label: 'Tag',
      type: 'relationship',
      relationTo: 'tags',
      hasMany: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: OPSI_STATUS,
      access: hanyaLewatTransisi('status'),
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'publishAt',
      label: 'Jadwal terbit',
      type: 'date',
      access: hanyaLewatTransisi('publishAt'),
      admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'publishedAt',
      label: 'Terbit pada',
      type: 'date',
      access: hanyaLewatTransisi('publishedAt'),
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'sponsored',
      label: 'Konten bersponsor',
      type: 'checkbox',
      defaultValue: false,
      access: { create: fieldEditorPlus, update: fieldEditorPlus },
      admin: {
        position: 'sidebar',
        description: 'Label "Konten Bersponsor" selalu tampil di kartu dan halaman artikel.',
      },
    },
    {
      name: 'readingTime',
      label: 'Waktu baca (menit)',
      type: 'number',
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'seo',
      type: 'group',
      fields: [
        { name: 'title', type: 'text', maxLength: 70 },
        { name: 'description', type: 'textarea', maxLength: 160 },
        { name: 'canonical', type: 'text', validate: validasiUrlHttp },
        { name: 'ogImage', type: 'upload', relationTo: 'media' },
      ],
    },
  ],
}
