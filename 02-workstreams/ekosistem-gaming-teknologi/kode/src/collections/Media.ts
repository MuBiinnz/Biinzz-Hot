import path from 'path'
import { APIError, type CollectionConfig } from 'payload'

import { isAktif, isEditorPlus, type PenggunaAkses } from '@/access/peran'
import { hookAuditHapus } from '@/lib/audit'
import { hookRevalidasiHapus, hookRevalidasiUbah } from '@/lib/revalidasi'

export const UKURAN_MAKS_MEDIA = 5 * 1024 * 1024 // 5 MB (TDD §8)
export const MIME_MEDIA = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']

const pengguna = (u: unknown) => u as PenggunaAkses | null

const milikSendiriAtauEditor = (u: PenggunaAkses | null) => {
  if (!isAktif(u)) return false
  return isEditorPlus(u) ? true : { uploadedBy: { equals: u.id } }
}

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Media', plural: 'Media' },
  access: {
    read: () => true,
    create: ({ req: { user } }) => isAktif(pengguna(user)),
    update: ({ req: { user } }) => milikSendiriAtauEditor(pengguna(user)),
    delete: ({ req: { user } }) => milikSendiriAtauEditor(pengguna(user)),
  },
  hooks: {
    afterChange: [hookRevalidasiUbah],
    afterDelete: [hookAuditHapus, hookRevalidasiHapus],
    beforeOperation: [
      ({ operation, req }) => {
        const file = req.file
        if (!file || (operation !== 'create' && operation !== 'update')) return
        if (file.size > UKURAN_MAKS_MEDIA) {
          throw new APIError('Ukuran file maksimal 5 MB.', 400)
        }
        // Nama acak: tidak membocorkan nama file asli dan mencegah tebakan URL.
        file.name = `${crypto.randomUUID()}${path.extname(file.name).toLowerCase()}`
      },
    ],
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'create' && req.user) data.uploadedBy = req.user.id
        return data
      },
    ],
  },
  fields: [
    {
      name: 'alt',
      label: 'Teks alternatif',
      type: 'text',
      required: true,
      admin: { description: 'Deskripsi gambar untuk pembaca layar dan SEO.' },
    },
    {
      name: 'uploadedBy',
      label: 'Diunggah oleh',
      type: 'relationship',
      relationTo: 'users',
      admin: { readOnly: true, position: 'sidebar' },
      access: { create: () => false, update: () => false },
    },
  ],
  upload: {
    // Lokal: kode/media. Di container: MEDIA_DIR menunjuk ke volume (deploy/compose.app.yml).
    staticDir: process.env.MEDIA_DIR || path.resolve(process.cwd(), 'media'),
    mimeTypes: MIME_MEDIA,
    // Original dikonversi ke webp: ukuran kecil, dan metadata EXIF (mis. lokasi GPS) terbuang.
    formatOptions: { format: 'webp', options: { quality: 82 } },
    imageSizes: [400, 800, 1200, 1600].map((width) => ({
      name: `w${width}`,
      width,
      withoutEnlargement: true,
      formatOptions: { format: 'webp', options: { quality: 80 } },
    })),
    adminThumbnail: 'w400',
    focalPoint: true,
  },
}
