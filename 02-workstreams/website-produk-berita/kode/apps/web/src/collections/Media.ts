import path from 'path'
import { APIError, type CollectionConfig } from 'payload'
import { isAdmin, isKontributorAktif } from '@/access'
import type { User } from '@/payload-types'

const MAKS_BYTE = 5 * 1024 * 1024

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
    create: ({ req: { user } }) => isAdmin(user as User | null) || isKontributorAktif(user as User | null),
    update: ({ req: { user } }) => isAdmin(user as User | null),
    delete: ({ req: { user } }) => isAdmin(user as User | null),
  },
  hooks: {
    beforeOperation: [
      ({ req, args }) => {
        const ukuran = req.file?.size ?? req.file?.data?.length ?? 0
        if (ukuran > MAKS_BYTE) throw new APIError('Ukuran gambar maksimal 5 MB.', 400, undefined, true)
        return args
      },
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
  upload: {
    // Fallback lokal bila R2 tidak diatur; di container = MEDIA_DIR=/app/media (volume, bisa ditulis user non-root).
    staticDir: process.env.MEDIA_DIR || path.resolve(process.cwd(), 'media'),
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  },
}
